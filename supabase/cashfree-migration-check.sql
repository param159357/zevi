begin;

-- Run inside a transaction and always ROLLBACK. Creates synthetic fixtures only.
-- The migration validation runner prepends the migration in the same transaction.
do $$
declare
  c uuid := gen_random_uuid();
  w uuid := gen_random_uuid();
  j uuid := gen_random_uuid();
  o uuid := gen_random_uuid();
  slab uuid;
  tax uuid;
  pay public.payments;
  again public.payments;
  assignment public.job_assignments;
  replay public.job_assignments;
  price jsonb := '{"budget_paise":50000,"client_commission_bps":600,"worker_commission_bps":500,"client_commission_paise":3000,"worker_commission_paise":2500,"tax_rate_bps":1800,"client_tax_paise":540,"worker_tax_paise":450,"client_total_paise":53540,"worker_net_paise":47050,"platform_gross_paise":5500,"floor_applied":false,"cap_applied":false}';
begin
  if has_function_privilege('authenticated', 'public.claim_job_assignment(uuid,uuid,uuid,uuid,public.assignment_source)', 'EXECUTE')
    or has_function_privilege('anon', 'public.open_cashfree_job_payment(uuid,uuid,uuid,uuid,uuid,jsonb)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.settle_cashfree_job_payment(uuid,text,text,bigint,text,uuid)', 'EXECUTE') then
    raise exception 'Payment RPC privilege boundary is open';
  end if;
  insert into auth.users(id,email,raw_user_meta_data) values
    (c, 'cashfree-test-' || c || '@example.invalid', '{"full_name":"Test Client"}'),
    (w, 'cashfree-test-' || w || '@example.invalid', '{"full_name":"Test Worker"}');
  update public.profiles set is_client = true where id = c;
  update public.profiles set is_worker = true where id = w;
  insert into public.worker_profiles(profile_id,status) values(w,'approved');
  insert into public.jobs(id,client_id,posted_as_other,title,description,budget_paise,status,published_at,deadline_at)
    values(j,c,true,'Cashfree transactional test','Synthetic job used only inside a rolled back transaction.',50000,'open',now(),now()+interval '2 days');
  insert into public.job_opt_ins(id,job_id,worker_id,software,turnaround,noticed_detail,brief_opened_at)
    values(o,j,w,'Test editor','One day','Synthetic test brief detail',now()-interval '30 seconds');
  select id into slab from public.commission_slabs where min_paise=50000 limit 1;
  select id into tax from public.tax_rates limit 1;

  set local role service_role;
  pay := public.open_cashfree_job_payment(j,o,c,slab,tax,price);
  if pay.provider <> 'cashfree' or pay.cashfree_order_id <> 'zevi_' || replace(pay.id::text,'-','') then
    raise exception 'Cashfree reference was not reserved atomically';
  end if;
  -- Prove the old 15-minute replacement rule cannot create another charge.
  update public.payments set created_at=now()-interval '1 day' where id=pay.id;
  again := public.open_cashfree_job_payment(j,o,c,slab,tax,price);
  if again.id <> pay.id then raise exception 'Reopen created a second payment'; end if;
  begin
    perform public.open_job_payment(j,o,c,slab,tax,price,15);
    raise exception 'Legacy opener replaced Cashfree order';
  exception when unique_violation then null; end;
  begin
    perform public.settle_cashfree_job_payment(pay.id,pay.cashfree_order_id,'123456',1,'upi',c);
    raise exception 'Wrong amount was accepted';
  exception when check_violation then null; end;
  begin
    perform public.settle_cashfree_job_payment(pay.id,pay.cashfree_order_id,'123456',53540,'upi',w);
    raise exception 'Wrong owner was accepted';
  exception when check_violation then null; end;
  if exists(select 1 from public.job_assignments where job_id=j) then raise exception 'Rejected payment assigned job'; end if;
  assignment := public.settle_cashfree_job_payment(pay.id,pay.cashfree_order_id,'123456',53540,'upi',c);
  replay := public.settle_cashfree_job_payment(pay.id,pay.cashfree_order_id,'123456',53540,'upi',c);
  if assignment.id <> replay.id or assignment.worker_id <> w then raise exception 'Settlement replay was not idempotent'; end if;
  if (select count(*) from public.ledger_transactions where job_id=j and kind='payment_captured') <> 1 then
    raise exception 'Expected exactly one capture ledger transaction';
  end if;
  if (select count(*) from public.job_events where job_id=j and event_type='job.paid') <> 1 then
    raise exception 'Expected exactly one payment event';
  end if;
  if (select count(*) from public.escrow_holds where job_id=j) <> 1 then raise exception 'Duplicate escrow'; end if;
  if (select sum(case when direction='debit' then amount_paise else -amount_paise end)
      from public.ledger_entries where job_id=j) <> 0 then raise exception 'Unbalanced capture ledger'; end if;
  begin
    perform public.settle_cashfree_job_payment(pay.id,pay.cashfree_order_id,'987654',53540,'upi',c);
    raise exception 'A second payment id replaced a captured payment';
  exception when check_violation then null; end;
  reset role;
end;
$$;
set constraints all immediate;

rollback;
select 'Cashfree migration and transactional checks passed; all fixtures rolled back' as result;
