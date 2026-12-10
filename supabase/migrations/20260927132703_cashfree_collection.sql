-- Cashfree collection only. Legacy Razorpay records and refunds remain readable.
-- No production Cashfree charges until refund/payout and fee reconciliation work.
alter table public.payments
  add column provider text not null default 'razorpay' check (provider in ('razorpay', 'cashfree')),
  add column cashfree_order_id text unique,
  add column cashfree_payment_id text unique,
  add column gateway_cost_recorded boolean not null default true,
  add constraint payments_provider_references check (
    (provider = 'razorpay' and cashfree_order_id is null and cashfree_payment_id is null)
    or (provider = 'cashfree' and razorpay_order_id is null and razorpay_payment_id is null)
  );

-- Assignment is an internal settlement operation, never a browser RPC.
revoke execute on function public.claim_job_assignment(uuid, uuid, uuid, uuid, public.assignment_source)
  from public, anon, authenticated;
grant execute on function public.claim_job_assignment(uuid, uuid, uuid, uuid, public.assignment_source)
  to service_role;

create or replace function public.open_cashfree_job_payment(
  p_job_id        uuid,
  p_opt_in_id     uuid,
  p_actor_id      uuid,
  p_slab_id       uuid,
  p_tax_rate_id   uuid,
  p_price         jsonb
)
returns public.payments
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target   public.jobs;
  opt_in   public.job_opt_ins;
  frozen   public.job_financials;
  existing public.payments;
  result   public.payments;

  v_budget       bigint := (p_price ->> 'budget_paise')::bigint;
  v_client_comm  bigint := (p_price ->> 'client_commission_paise')::bigint;
  v_client_tax   bigint := (p_price ->> 'client_tax_paise')::bigint;
  v_worker_comm  bigint := (p_price ->> 'worker_commission_paise')::bigint;
  v_worker_tax   bigint := (p_price ->> 'worker_tax_paise')::bigint;
  v_client_total bigint := (p_price ->> 'client_total_paise')::bigint;
  v_worker_net   bigint := (p_price ->> 'worker_net_paise')::bigint;
  v_gross        bigint := (p_price ->> 'platform_gross_paise')::bigint;
begin
  select * into target from public.jobs where id = p_job_id for update;

  if not found then
    raise exception 'job % does not exist', p_job_id using errcode = 'no_data_found';
  end if;

  if target.client_id <> p_actor_id then
    raise exception 'only the client of this job may pay for it'
      using errcode = 'insufficient_privilege';
  end if;

  if target.status <> 'open' then
    raise exception 'job % is % and cannot be paid for', p_job_id, target.status
      using errcode = 'check_violation';
  end if;

  if exists (
    select 1 from public.job_assignments a
    where a.job_id = p_job_id and a.status = 'active'
  ) then
    raise exception 'job % already has an active assignment', p_job_id
      using errcode = 'unique_violation';
  end if;

  select * into opt_in
  from public.job_opt_ins
  where id = p_opt_in_id and job_id = p_job_id;

  if not found then
    raise exception 'opt-in % is not on job %', p_opt_in_id, p_job_id
      using errcode = 'no_data_found';
  end if;

  if opt_in.status not in ('active', 'shortlisted') then
    raise exception 'opt-in % is % and cannot be selected', p_opt_in_id, opt_in.status
      using errcode = 'check_violation';
  end if;

  if not public.is_active_worker(opt_in.worker_id) then
    raise exception 'worker % is not eligible to take work', opt_in.worker_id
      using errcode = 'check_violation';
  end if;

  -- ---- the price must add up, and must be this job's ----------------------

  if target.budget_paise is null or v_budget <> target.budget_paise then
    raise exception 'priced % paise against a job whose budget is %',
      v_budget, target.budget_paise using errcode = 'check_violation';
  end if;

  if v_gross <> v_client_comm + v_worker_comm then
    raise exception 'commission shares (% + %) do not sum to the gross %',
      v_client_comm, v_worker_comm, v_gross using errcode = 'check_violation';
  end if;

  if v_client_total <> v_budget + v_client_comm + v_client_tax then
    raise exception 'client total % is not % + % + %',
      v_client_total, v_budget, v_client_comm, v_client_tax using errcode = 'check_violation';
  end if;

  if v_worker_net <> v_budget - v_worker_comm - v_worker_tax then
    raise exception 'worker net % is not % - % - %',
      v_worker_net, v_budget, v_worker_comm, v_worker_tax using errcode = 'check_violation';
  end if;

  -- Spec §8's slabs top out at 13%; a fee at half the job is a bug upstream,
  -- and this is the last point before a real card is charged.
  if v_gross <= 0 or v_gross * 2 >= v_budget then
    raise exception 'refusing a commission of % paise on a % paise job', v_gross, v_budget
      using errcode = 'check_violation';
  end if;

  -- ---- freeze it ----------------------------------------------------------

  insert into public.job_financials (
    job_id, slab_id, tax_rate_id, budget_paise,
    client_commission_bps, worker_commission_bps,
    client_commission_paise, worker_commission_paise,
    tax_rate_bps, client_tax_paise, worker_tax_paise,
    floor_applied, cap_applied,
    client_total_paise, worker_net_paise, platform_gross_paise
  )
  values (
    p_job_id, p_slab_id, p_tax_rate_id, v_budget,
    (p_price ->> 'client_commission_bps')::integer,
    (p_price ->> 'worker_commission_bps')::integer,
    v_client_comm, v_worker_comm,
    (p_price ->> 'tax_rate_bps')::integer, v_client_tax, v_worker_tax,
    coalesce((p_price ->> 'floor_applied')::boolean, false),
    coalesce((p_price ->> 'cap_applied')::boolean, false),
    v_client_total, v_worker_net, v_gross
  )
  on conflict (job_id) do nothing;

  -- Read back rather than use the values above: on a second attempt the row
  -- already there is the price this job was quoted, and it wins.
  select * into frozen from public.job_financials where job_id = p_job_id;

  -- Never age out an order locally: a pending bank response can arrive later.
  select * into existing from public.payments
  where job_id = p_job_id and status in ('created', 'authorized', 'captured')
  order by created_at desc limit 1;
  if found then
    if existing.provider = 'cashfree' and existing.opt_in_id = p_opt_in_id
       and existing.amount_paise = frozen.client_total_paise then
      return existing;
    end if;
    raise exception 'job % already has a payment in flight', p_job_id
      using errcode = 'unique_violation';
  end if;

  insert into public.payments (
    provider, gateway_cost_recorded, job_id, client_id, opt_in_id, status, amount_paise,
    job_budget_paise, client_commission_paise, client_tax_paise
  )
  values (
    'cashfree', false, p_job_id, p_actor_id, p_opt_in_id, 'created'::public.payment_status,
    frozen.client_total_paise, frozen.budget_paise,
    frozen.client_commission_paise, frozen.client_tax_paise
  )
  returning * into result;

  insert into public.job_events (job_id, actor_id, actor_role, event_type, metadata)
  values (
    p_job_id, p_actor_id, 'client'::public.party_role, 'payment.opened',
    jsonb_build_object(
      'payment_id', result.id,
      'opt_in_id', p_opt_in_id,
      'amount_paise', result.amount_paise
    )
  );

  update public.payments
  set cashfree_order_id = 'zevi_' || replace(result.id::text, '-', '')
  where id = result.id returning * into result;
  return result;
end;
$$;

create or replace function public.open_job_payment(
  p_job_id        uuid,
  p_opt_in_id     uuid,
  p_actor_id      uuid,
  p_slab_id       uuid,
  p_tax_rate_id   uuid,
  p_price         jsonb,
  p_reuse_minutes integer default 15
)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  target   public.jobs;
  opt_in   public.job_opt_ins;
  frozen   public.job_financials;
  existing public.payments;
  result   public.payments;

  v_budget       bigint := (p_price ->> 'budget_paise')::bigint;
  v_client_comm  bigint := (p_price ->> 'client_commission_paise')::bigint;
  v_client_tax   bigint := (p_price ->> 'client_tax_paise')::bigint;
  v_worker_comm  bigint := (p_price ->> 'worker_commission_paise')::bigint;
  v_worker_tax   bigint := (p_price ->> 'worker_tax_paise')::bigint;
  v_client_total bigint := (p_price ->> 'client_total_paise')::bigint;
  v_worker_net   bigint := (p_price ->> 'worker_net_paise')::bigint;
  v_gross        bigint := (p_price ->> 'platform_gross_paise')::bigint;
begin
  select * into target from public.jobs where id = p_job_id for update;

  if not found then
    raise exception 'job % does not exist', p_job_id using errcode = 'no_data_found';
  end if;

  if target.client_id <> p_actor_id then
    raise exception 'only the client of this job may pay for it'
      using errcode = 'insufficient_privilege';
  end if;

  if target.status <> 'open' then
    raise exception 'job % is % and cannot be paid for', p_job_id, target.status
      using errcode = 'check_violation';
  end if;

  if exists (
    select 1 from public.job_assignments a
    where a.job_id = p_job_id and a.status = 'active'
  ) then
    raise exception 'job % already has an active assignment', p_job_id
      using errcode = 'unique_violation';
  end if;

  select * into opt_in
  from public.job_opt_ins
  where id = p_opt_in_id and job_id = p_job_id;

  if not found then
    raise exception 'opt-in % is not on job %', p_opt_in_id, p_job_id
      using errcode = 'no_data_found';
  end if;

  if opt_in.status not in ('active', 'shortlisted') then
    raise exception 'opt-in % is % and cannot be selected', p_opt_in_id, opt_in.status
      using errcode = 'check_violation';
  end if;

  if not public.is_active_worker(opt_in.worker_id) then
    raise exception 'worker % is not eligible to take work', opt_in.worker_id
      using errcode = 'check_violation';
  end if;

  -- ---- the price must add up, and must be this job's ----------------------

  if target.budget_paise is null or v_budget <> target.budget_paise then
    raise exception 'priced % paise against a job whose budget is %',
      v_budget, target.budget_paise using errcode = 'check_violation';
  end if;

  if v_gross <> v_client_comm + v_worker_comm then
    raise exception 'commission shares (% + %) do not sum to the gross %',
      v_client_comm, v_worker_comm, v_gross using errcode = 'check_violation';
  end if;

  if v_client_total <> v_budget + v_client_comm + v_client_tax then
    raise exception 'client total % is not % + % + %',
      v_client_total, v_budget, v_client_comm, v_client_tax using errcode = 'check_violation';
  end if;

  if v_worker_net <> v_budget - v_worker_comm - v_worker_tax then
    raise exception 'worker net % is not % - % - %',
      v_worker_net, v_budget, v_worker_comm, v_worker_tax using errcode = 'check_violation';
  end if;

  -- Spec §8's slabs top out at 13%; a fee at half the job is a bug upstream,
  -- and this is the last point before a real card is charged.
  if v_gross <= 0 or v_gross * 2 >= v_budget then
    raise exception 'refusing a commission of % paise on a % paise job', v_gross, v_budget
      using errcode = 'check_violation';
  end if;

  -- ---- freeze it ----------------------------------------------------------

  insert into public.job_financials (
    job_id, slab_id, tax_rate_id, budget_paise,
    client_commission_bps, worker_commission_bps,
    client_commission_paise, worker_commission_paise,
    tax_rate_bps, client_tax_paise, worker_tax_paise,
    floor_applied, cap_applied,
    client_total_paise, worker_net_paise, platform_gross_paise
  )
  values (
    p_job_id, p_slab_id, p_tax_rate_id, v_budget,
    (p_price ->> 'client_commission_bps')::integer,
    (p_price ->> 'worker_commission_bps')::integer,
    v_client_comm, v_worker_comm,
    (p_price ->> 'tax_rate_bps')::integer, v_client_tax, v_worker_tax,
    coalesce((p_price ->> 'floor_applied')::boolean, false),
    coalesce((p_price ->> 'cap_applied')::boolean, false),
    v_client_total, v_worker_net, v_gross
  )
  on conflict (job_id) do nothing;

  -- Read back rather than use the values above: on a second attempt the row
  -- already there is the price this job was quoted, and it wins.
  select * into frozen from public.job_financials where job_id = p_job_id;

  if exists (select 1 from public.payments where job_id = p_job_id
    and provider = 'cashfree' and status in ('created', 'authorized', 'captured')) then
    raise exception 'job % already has a payment in flight', p_job_id using errcode = 'unique_violation';
  end if;

  -- ---- one live attempt at a time ----------------------------------------

  if exists (
    select 1 from public.payments
    where job_id = p_job_id and status in ('authorized', 'captured')
  ) then
    raise exception 'job % already has a payment in flight', p_job_id
      using errcode = 'unique_violation';
  end if;

  -- A client who reloaded the checkout gets the order they already have.
  -- Razorpay bills nothing for an unpaid order, but two live ones for a job is
  -- how a client ends up charged twice for the same hire.
  select * into existing
  from public.payments
  where job_id = p_job_id
    and status = 'created'
    and opt_in_id = p_opt_in_id
    and amount_paise = frozen.client_total_paise
    and razorpay_order_id is not null
    and created_at > now() - make_interval(mins => p_reuse_minutes)
  order by created_at desc
  limit 1;

  if found then
    return existing;
  end if;

  -- Anything else stale for this job is abandoned, and the partial unique index
  -- above will not have two of them.
  update public.payments
     set status = 'failed'::public.payment_status,
         failed_at = now(),
         failure_reason = 'superseded by a new checkout'
   where job_id = p_job_id and status = 'created';

  insert into public.payments (
    job_id, client_id, opt_in_id, status, amount_paise,
    job_budget_paise, client_commission_paise, client_tax_paise
  )
  values (
    p_job_id, p_actor_id, p_opt_in_id, 'created'::public.payment_status,
    frozen.client_total_paise, frozen.budget_paise,
    frozen.client_commission_paise, frozen.client_tax_paise
  )
  returning * into result;

  insert into public.job_events (job_id, actor_id, actor_role, event_type, metadata)
  values (
    p_job_id, p_actor_id, 'client'::public.party_role, 'payment.opened',
    jsonb_build_object(
      'payment_id', result.id,
      'opt_in_id', p_opt_in_id,
      'amount_paise', result.amount_paise
    )
  );

  return result;
end;
$$;

create or replace function public.settle_job_payment_and_assign(
  p_payment_id uuid,
  p_actor_id   uuid default null
)
returns public.job_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.jobs;
  pay    public.payments;
  frozen public.job_financials;
  opt_in public.job_opt_ins;
  claim  public.job_assignments;

  v_job_id  uuid;
  v_actor   uuid;
  v_txn_id  uuid;
  v_gateway bigint;

  acct_escrow   uuid;
  acct_revenue  uuid;
  acct_tax      uuid;
  acct_gateway  uuid;
  acct_external uuid;
begin
  select job_id into v_job_id from public.payments where id = p_payment_id;

  if v_job_id is null then
    raise exception 'payment % does not exist', p_payment_id using errcode = 'no_data_found';
  end if;

  -- Jobs before payments, always. `open_job_payment` takes them in that order
  -- too, and two functions that disagree about lock order deadlock the first
  -- time a client reloads checkout while a webhook lands.
  select * into target from public.jobs where id = v_job_id for update;
  select * into pay from public.payments where id = p_payment_id for update;

  v_actor := coalesce(p_actor_id, pay.client_id);

  if target.client_id <> pay.client_id or target.client_id <> v_actor then
    raise exception 'payment % does not belong to the client of job %', p_payment_id, v_job_id
      using errcode = 'insufficient_privilege';
  end if;

  -- ---- already done? ------------------------------------------------------

  if pay.status = 'captured' then
    select * into claim
    from public.job_assignments
    where payment_id = p_payment_id order by created_at desc limit 1;

    if found then
      return claim;
    end if;
  end if;

  -- `razorpay_payment_id` is the token that says the gateway has the money.
  -- Only code that has captured writes it, and nothing here proceeds without it.
  if (pay.provider = 'razorpay' and pay.razorpay_payment_id is null)
     or (pay.provider = 'cashfree' and pay.cashfree_payment_id is null) then
    raise exception 'payment % has no captured gateway payment behind it', p_payment_id
      using errcode = 'check_violation';
  end if;

  if pay.status not in ('authorized', 'captured') then
    raise exception 'payment % is %, not settleable', p_payment_id, pay.status
      using errcode = 'check_violation';
  end if;

  if pay.opt_in_id is null then
    raise exception 'payment % names no opt-in to assign', p_payment_id
      using errcode = 'check_violation';
  end if;

  select * into frozen from public.job_financials where job_id = v_job_id;

  if not found then
    raise exception 'job % has no frozen price', v_job_id using errcode = 'no_data_found';
  end if;

  if pay.amount_paise <> frozen.client_total_paise then
    raise exception 'payment % charged % but the job was priced at %',
      p_payment_id, pay.amount_paise, frozen.client_total_paise
      using errcode = 'check_violation';
  end if;

  select * into opt_in from public.job_opt_ins where id = pay.opt_in_id;

  if not found or opt_in.job_id <> v_job_id then
    raise exception 'opt-in % is not on job %', pay.opt_in_id, v_job_id
      using errcode = 'no_data_found';
  end if;

  -- ---- the money is ours to record ---------------------------------------

  update public.payments
     set status      = 'captured'::public.payment_status,
         captured_at = coalesce(captured_at, now())
   where id = p_payment_id;

  -- Escrow holds the budget. The worker's own commission is still inside it and
  -- comes out at release, which is when it is earned.
  if not exists (
    select 1 from public.escrow_holds
    where job_id = v_job_id and status in ('held', 'frozen')
  ) then
    insert into public.escrow_holds (job_id, payment_id, amount_paise, status)
    values (v_job_id, p_payment_id, frozen.budget_paise, 'held'::public.escrow_status);
  end if;

  -- ---- the ledger ---------------------------------------------------------

  insert into public.ledger_transactions (
    kind, job_id, reference_type, reference_id, description, idempotency_key, created_by
  )
  values (
    'payment_captured'::public.ledger_txn_kind, v_job_id, 'payment', p_payment_id,
    'Client payment captured at selection',
    case when pay.provider = 'cashfree' then 'cashfree_payment_captured:' || pay.cashfree_payment_id
         else 'payment_captured:' || pay.razorpay_payment_id end,
    v_actor
  )
  on conflict (idempotency_key) do nothing
  returning id into v_txn_id;

  -- Null means a replay got here first and the entries are already written.
  if v_txn_id is not null then
    select id into acct_escrow   from public.ledger_accounts where code = 'escrow';
    select id into acct_revenue  from public.ledger_accounts where code = 'platform_revenue';
    select id into acct_tax      from public.ledger_accounts where code = 'tax_payable';
    select id into acct_gateway  from public.ledger_accounts where code = 'gateway_fees';
    select id into acct_external from public.ledger_accounts where code = 'external';

    if acct_escrow is null or acct_revenue is null or acct_tax is null
       or acct_gateway is null or acct_external is null then
      raise exception 'the platform ledger accounts are missing. Check migration 0018.'
        using errcode = 'no_data_found';
    end if;

    -- In, from the world outside Zevi.
    insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
    values (v_txn_id, acct_external, 'credit'::public.ledger_direction, pay.amount_paise, v_job_id);

    -- Out, three ways.
    insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
    values (v_txn_id, acct_escrow, 'debit'::public.ledger_direction, frozen.budget_paise, v_job_id);

    if frozen.client_commission_paise > 0 then
      insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
      values (v_txn_id, acct_revenue, 'debit'::public.ledger_direction,
              frozen.client_commission_paise, v_job_id);
    end if;

    if frozen.client_tax_paise > 0 then
      insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
      values (v_txn_id, acct_tax, 'debit'::public.ledger_direction,
              frozen.client_tax_paise, v_job_id);
    end if;

    -- Razorpay's cut, as a cost against revenue. Balances on its own two legs,
    -- so the deferred balance trigger is satisfied either way.
    v_gateway := coalesce(pay.gateway_fee_paise, 0) + coalesce(pay.gateway_tax_paise, 0);

    if v_gateway > 0 then
      insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
      values (v_txn_id, acct_gateway, 'debit'::public.ledger_direction, v_gateway, v_job_id);

      insert into public.ledger_entries (transaction_id, account_id, direction, amount_paise, job_id)
      values (v_txn_id, acct_revenue, 'credit'::public.ledger_direction, v_gateway, v_job_id);
    end if;

    -- ---- who did it, and what it cost ------------------------------------
    --
    -- Written before the claim so the timeline reads paid, then assigned, and
    -- inside the same guard as the ledger so a retry does not write it twice —
    -- `job_events` is append-only, so a duplicate is permanent.
    --
    -- The actor is the client. `claim_job_assignment` runs under the
    -- service-role key from here and records its own event as 'system', which
    -- is accurate — the settlement assigned the job — and this is the row that
    -- names the person who paid for it.

    insert into public.job_events (job_id, actor_id, actor_role, event_type, metadata)
    values (
      v_job_id, v_actor, 'client'::public.party_role, 'job.paid',
      jsonb_build_object(
        'payment_id', p_payment_id,
        'provider', pay.provider,
        'gateway_payment_id', coalesce(pay.cashfree_payment_id, pay.razorpay_payment_id),
        'gateway_cost_recorded', pay.gateway_cost_recorded,
        'amount_paise', pay.amount_paise,
        'budget_paise', frozen.budget_paise,
        'commission_paise', frozen.platform_gross_paise,
        'client_commission_paise', frozen.client_commission_paise,
        'client_tax_paise', frozen.client_tax_paise,
        'escrow_paise', frozen.budget_paise,
        'gateway_fee_paise', v_gateway
      )
    );
  end if;

  -- The lock on `jobs` is already ours, so this cannot race a second click.
  claim := public.claim_job_assignment(
    p_job_id     => v_job_id,
    p_worker_id  => opt_in.worker_id,
    p_opt_in_id  => pay.opt_in_id,
    p_payment_id => p_payment_id,
    p_source     => 'shortlist'::public.assignment_source
  );

  return claim;
end;
$$;

create or replace function public.claim_refund_batch(p_limit integer default 10)
returns table (
  id                  uuid,
  job_id              uuid,
  payment_id          uuid,
  razorpay_payment_id text,
  razorpay_refund_id  text,
  amount_paise        bigint,
  reason              text,
  note                text,
  attempts            integer,
  -- What the gateway kept on the capture, and what was charged, so the drain
  -- can work out the share of it this refund absorbs (spec §14) without a
  -- second round trip per row. None of the three decides what moves.
  charged_paise       bigint,
  gateway_fee_paise   bigint,
  gateway_tax_paise   bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stale interval := make_interval(mins => public.setting_int('refund.claim_stale_minutes', 15));
begin
  -- A CTE the outer SELECT reads, rather than `return query update … returning`:
  -- the output columns of a `returns table` are plpgsql variables with the same
  -- names as the columns being written, and this keeps that ambiguity somewhere
  -- Postgres resolves rather than somewhere it guesses (0032).
  return query
  with claimed as (
    update public.refunds r
    set status          = 'processing'::public.refund_status,
        attempts        = r.attempts + case when r.razorpay_refund_id is null then 1 else 0 end,
        next_attempt_at = now() + v_stale
    where r.id in (
      select due.id
      from public.refunds due
      where due.status in ('pending'::public.refund_status, 'processing'::public.refund_status)
        and due.next_attempt_at <= now()
        and exists (select 1 from public.payments gateway
                    where gateway.id = due.payment_id and gateway.provider = 'razorpay')
      order by due.next_attempt_at
      limit greatest(coalesce(p_limit, 10), 0)
      for update of due skip locked
    )
    -- RETURNING reads the whole row, not only the columns the SET touched, so
    -- `razorpay_refund_id` — the thing that decides submit versus poll — comes
    -- back from the same statement that claimed it rather than from a second
    -- read that a concurrent drain could have moved underneath.
    returning r.id, r.job_id, r.payment_id, r.razorpay_refund_id, r.amount_paise,
              r.reason, r.note, r.attempts, r.created_at
  )
  select c.id, c.job_id, c.payment_id, p.razorpay_payment_id, c.razorpay_refund_id,
         c.amount_paise, c.reason::text, c.note, c.attempts,
         p.amount_paise, p.gateway_fee_paise, p.gateway_tax_paise
  from claimed c
  join public.payments p on p.id = c.payment_id
  -- Oldest first. Ordering by `next_attempt_at` would be ordering by a column
  -- the update above just set to the same instant for every row in the batch.
  order by c.created_at;
end;
$$;


-- One transaction records the verified gateway payment, ledger, and assignment.
-- INVOKER: service_role already has the required table privileges.
create or replace function public.settle_cashfree_job_payment(
  p_payment_id uuid, p_order_id text, p_gateway_payment_id text,
  p_amount_paise bigint, p_method text default null, p_actor_id uuid default null
)
returns public.job_assignments
language plpgsql security invoker set search_path = ''
as $$
declare
  pay public.payments;
  v_job_id uuid;
begin
  select job_id into v_job_id from public.payments where id = p_payment_id;
  perform 1 from public.jobs where id = v_job_id for update;
  select * into pay from public.payments where id = p_payment_id for update;
  if not found or pay.provider <> 'cashfree' or pay.cashfree_order_id is distinct from p_order_id
     or pay.amount_paise is distinct from p_amount_paise
     or p_gateway_payment_id is null or p_gateway_payment_id !~ '^[0-9]+$'
     or (p_actor_id is not null and pay.client_id <> p_actor_id) then
    raise exception 'Cashfree payment does not match the reserved order' using errcode = 'check_violation';
  end if;
  if pay.cashfree_payment_id is not null and pay.cashfree_payment_id <> p_gateway_payment_id then
    raise exception 'Cashfree payment needs reconciliation' using errcode = 'check_violation';
  end if;
  if pay.status not in ('created', 'authorized', 'captured') then
    raise exception 'Cashfree payment is not settleable' using errcode = 'check_violation';
  end if;
  if pay.status <> 'captured' then
    update public.payments set cashfree_payment_id = p_gateway_payment_id,
      status = 'authorized'::public.payment_status, method = p_method
    where id = p_payment_id;
  end if;
  return public.settle_job_payment_and_assign(p_payment_id, p_actor_id);
end;
$$;

revoke execute on function public.open_cashfree_job_payment(uuid,uuid,uuid,uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.open_cashfree_job_payment(uuid,uuid,uuid,uuid,uuid,jsonb) to service_role;
revoke execute on function public.settle_cashfree_job_payment(uuid,text,text,bigint,text,uuid) from public, anon, authenticated;
grant execute on function public.settle_cashfree_job_payment(uuid,text,text,bigint,text,uuid) to service_role;

