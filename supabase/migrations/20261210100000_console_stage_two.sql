-- ============================================================================
-- Zevi — console stage 2: refunds, reports, categories, settings, team,
-- analytics and email health
--
-- Every write below follows the rule every earlier console decision follows:
-- service-role only, the permission looked up from the actor id (under the
-- service key auth.uid() is null and admin_can() would say no to a super
-- admin), the change and its audit row in one transaction.
--
-- The two reads that need more than a policy (the team list and the metrics)
-- are security-definer functions callable by signed-in users, gated inside on
-- admin_can() against the caller's own session.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- The permission check every decision below repeats.
-- ----------------------------------------------------------------------------

create or replace function public.actor_has_permission(p_actor_id uuid, p_permission public.admin_permission)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    join public.admin_roles r on r.id = au.role_id
    where au.profile_id = p_actor_id
      and au.is_active
      and (r.is_super or p_permission = any (r.permissions))
  );
$$;

revoke execute on function public.actor_has_permission(uuid, public.admin_permission)
  from public, anon, authenticated;
grant execute on function public.actor_has_permission(uuid, public.admin_permission) to service_role;

-- ----------------------------------------------------------------------------
-- Email health: 0039 promised a manage_users select policy "when the console
-- grows a screen for this". This is that screen.
-- ----------------------------------------------------------------------------

grant select on public.email_suppressions to authenticated;

create policy "user managers read suppressions"
  on public.email_suppressions for select to authenticated
  using ((select public.admin_can('manage_users')));

-- ----------------------------------------------------------------------------
-- Refunds: put a failed refund back in the queue.
--
-- Only when Razorpay never accepted it (no razorpay_refund_id): a gateway
-- outage or a timeout spent the attempts, and the drain can safely try again.
-- A refund Razorpay accepted and the bank then rejected is refused here —
-- re-submitting it would post a second refund to the same dead card, which is
-- exactly what 0038 refuses to do automatically. That case needs a person to
-- reach the client.
-- ----------------------------------------------------------------------------

create or replace function public.retry_failed_refund(p_refund_id uuid, p_actor_id uuid, p_note text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_refund public.refunds%rowtype;
  v_note   text := nullif(btrim(p_note), '');
begin
  if v_note is null or char_length(v_note) < 3 then
    return 'note_required';
  end if;

  if not public.actor_has_permission(p_actor_id, 'manage_payouts'::public.admin_permission) then
    return 'forbidden';
  end if;

  select * into v_refund from public.refunds r where r.id = p_refund_id for update;
  if not found then
    return 'not_found';
  end if;

  if v_refund.status <> 'failed'::public.refund_status then
    return 'not_failed';
  end if;

  if v_refund.razorpay_refund_id is not null then
    return 'accepted_by_gateway';
  end if;

  update public.refunds
     set status          = 'pending'::public.refund_status,
         attempts        = 0,
         failure_reason  = null,
         next_attempt_at = now(),
         updated_at      = now()
   where id = v_refund.id;

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id, 'refund.retry', 'refunds', v_refund.id, v_note,
    jsonb_build_object('status', v_refund.status, 'attempts', v_refund.attempts,
                       'failure_reason', v_refund.failure_reason),
    jsonb_build_object('status', 'pending', 'attempts', 0)
  );

  return 'queued';
end;
$$;

-- ----------------------------------------------------------------------------
-- Reports: move one along. Sanctions stay on the Users screen, where
-- apply_user_sanction() already writes its own audit row; this records what
-- was decided about the report itself.
-- ----------------------------------------------------------------------------

create or replace function public.resolve_report(
  p_report_id uuid,
  p_actor_id  uuid,
  p_outcome   text,
  p_note      text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report public.reports%rowtype;
  v_note   text := nullif(btrim(p_note), '');
  v_status public.report_status;
begin
  if p_outcome not in ('reviewing', 'actioned', 'dismissed') then
    return 'invalid_outcome';
  end if;

  if v_note is null or char_length(v_note) < 3 then
    return 'note_required';
  end if;

  if not public.actor_has_permission(p_actor_id, 'resolve_reports'::public.admin_permission) then
    return 'forbidden';
  end if;

  select * into v_report from public.reports r where r.id = p_report_id for update;
  if not found then
    return 'not_found';
  end if;

  if v_report.status in ('actioned'::public.report_status, 'dismissed'::public.report_status) then
    return 'already_closed';
  end if;

  v_status := p_outcome::public.report_status;

  update public.reports
     set status            = v_status,
         assigned_admin_id = p_actor_id,
         resolution_note   = v_note,
         resolved_at       = case when p_outcome = 'reviewing' then null else now() end,
         updated_at        = now()
   where id = v_report.id;

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id, 'report.' || p_outcome, 'reports', v_report.id, v_note,
    jsonb_build_object('status', v_report.status),
    jsonb_build_object('status', v_status)
  );

  return v_status::text;
end;
$$;

-- ----------------------------------------------------------------------------
-- Categories: add one, or edit one. Retiring is an edit to status; a category
-- is never deleted, because jobs, samples and stats reference it.
-- ----------------------------------------------------------------------------

create or replace function public.save_category(
  p_actor_id    uuid,
  p_category_id uuid,
  p_name        text,
  p_slug        text,
  p_description text,
  p_status      public.category_status,
  p_sample_min  integer,
  p_sample_max  integer,
  p_position    integer,
  p_reason      text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before public.categories%rowtype;
  v_name   text := nullif(btrim(p_name), '');
  v_slug   text := lower(nullif(btrim(p_slug), ''));
  v_reason text := nullif(btrim(p_reason), '');
  v_id     uuid;
begin
  if v_reason is null or char_length(v_reason) < 3 then
    return 'reason_required';
  end if;

  if v_name is null or char_length(v_name) > 60 then
    return 'invalid_name';
  end if;

  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    return 'invalid_slug';
  end if;

  if p_sample_min is null or p_sample_max is null or p_sample_min < 1 or p_sample_max < p_sample_min or p_sample_max > 20 then
    return 'invalid_samples';
  end if;

  if not public.actor_has_permission(p_actor_id, 'manage_categories'::public.admin_permission) then
    return 'forbidden';
  end if;

  if exists (
    select 1 from public.categories c
    where c.slug = v_slug and (p_category_id is null or c.id <> p_category_id)
  ) then
    return 'slug_taken';
  end if;

  if p_category_id is null then
    insert into public.categories (slug, name, description, status, position, sample_min, sample_max)
    values (v_slug, v_name, nullif(btrim(p_description), ''), coalesce(p_status, 'active'::public.category_status),
            coalesce(p_position, 0), p_sample_min, p_sample_max)
    returning id into v_id;

    insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, after_state)
    values (p_actor_id, 'category.create', 'categories', v_id, v_reason,
            jsonb_build_object('slug', v_slug, 'name', v_name, 'status', coalesce(p_status, 'active'::public.category_status)));

    return 'created';
  end if;

  select * into v_before from public.categories c where c.id = p_category_id for update;
  if not found then
    return 'not_found';
  end if;

  update public.categories
     set slug        = v_slug,
         name        = v_name,
         description = nullif(btrim(p_description), ''),
         status      = coalesce(p_status, v_before.status),
         position    = coalesce(p_position, v_before.position),
         sample_min  = p_sample_min,
         sample_max  = p_sample_max
   where id = p_category_id;

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id, 'category.update', 'categories', p_category_id, v_reason,
    jsonb_build_object('slug', v_before.slug, 'name', v_before.name, 'status', v_before.status,
                       'sample_min', v_before.sample_min, 'sample_max', v_before.sample_max),
    jsonb_build_object('slug', v_slug, 'name', v_name, 'status', coalesce(p_status, v_before.status),
                       'sample_min', p_sample_min, 'sample_max', p_sample_max)
  );

  return 'updated';
end;
$$;

-- ----------------------------------------------------------------------------
-- Settings: change one tunable. The value must match the row's declared type,
-- because setting_int() casting "abc" fails at runtime on whatever money path
-- reads it next. Commission slabs, tax rates and fees are versioned tables and
-- are deliberately not editable here.
-- ----------------------------------------------------------------------------

create or replace function public.update_platform_setting(
  p_actor_id uuid,
  p_key      text,
  p_value    jsonb,
  p_reason   text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before public.platform_settings%rowtype;
  v_reason text := nullif(btrim(p_reason), '');
begin
  if v_reason is null or char_length(v_reason) < 3 then
    return 'reason_required';
  end if;

  if not public.actor_has_permission(p_actor_id, 'manage_settings'::public.admin_permission) then
    return 'forbidden';
  end if;

  select * into v_before from public.platform_settings s where s.key = p_key for update;
  if not found then
    return 'not_found';
  end if;

  if p_value is null then
    return 'invalid_value';
  end if;

  if v_before.value_type = 'int' then
    if jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric <> trunc((p_value #>> '{}')::numeric) then
      return 'invalid_value';
    end if;
  elsif v_before.value_type = 'bool' then
    if jsonb_typeof(p_value) <> 'boolean' then
      return 'invalid_value';
    end if;
  elsif v_before.value_type = 'text' then
    if jsonb_typeof(p_value) <> 'string' then
      return 'invalid_value';
    end if;
  end if;

  if v_before.value = p_value then
    return 'unchanged';
  end if;

  update public.platform_settings
     set value      = p_value,
         updated_by = p_actor_id
   where key = p_key;

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id, 'setting.update', 'platform_settings', null, v_reason,
    jsonb_build_object('key', p_key, 'value', v_before.value),
    jsonb_build_object('key', p_key, 'value', p_value)
  );

  return 'updated';
end;
$$;

-- ----------------------------------------------------------------------------
-- Team: who is in the console, and changing that without the SQL editor.
-- ----------------------------------------------------------------------------

create or replace function public.list_console_team()
returns table (
  profile_id uuid,
  full_name  text,
  email      text,
  role_code  text,
  role_name  text,
  is_active  boolean,
  granted_at timestamptz,
  revoked_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.admin_can('manage_admins'::public.admin_permission) then
    return;
  end if;

  return query
    select au.profile_id, p.full_name, p.email, r.code, r.name, au.is_active, au.granted_at, au.revoked_at
    from public.admin_users au
    join public.profiles p on p.id = au.profile_id
    join public.admin_roles r on r.id = au.role_id
    order by au.is_active desc, p.full_name;
end;
$$;

create or replace function public.list_console_roles()
returns table (code text, name text, description text, is_super boolean, permissions text[])
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.admin_can('manage_admins'::public.admin_permission) then
    return;
  end if;

  return query
    select r.code, r.name, r.description, r.is_super, r.permissions::text[]
    from public.admin_roles r
    order by r.is_super desc, r.name;
end;
$$;

create or replace function public.set_console_member(
  p_actor_id  uuid,
  p_email     text,
  p_role_code text,
  p_active    boolean,
  p_reason    text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason      text := nullif(btrim(p_reason), '');
  v_profile_id  uuid;
  v_role        public.admin_roles%rowtype;
  v_existing    public.admin_users%rowtype;
  v_was_super   boolean := false;
  v_supers_left integer;
begin
  if v_reason is null or char_length(v_reason) < 3 then
    return 'reason_required';
  end if;

  if not public.actor_has_permission(p_actor_id, 'manage_admins'::public.admin_permission) then
    return 'forbidden';
  end if;

  select p.id into v_profile_id from public.profiles p where lower(p.email) = lower(btrim(p_email));
  if v_profile_id is null then
    return 'no_such_account';
  end if;

  if v_profile_id = p_actor_id then
    return 'cannot_change_self';
  end if;

  select * into v_role from public.admin_roles r where r.code = p_role_code;
  if not found then
    return 'no_such_role';
  end if;

  -- Serialise team changes so two people cannot remove the last two supers
  -- at the same moment.
  perform 1 from public.admin_roles r where r.is_super for update;

  select * into v_existing from public.admin_users au where au.profile_id = v_profile_id for update;

  if found then
    select r.is_super into v_was_super from public.admin_roles r where r.id = v_existing.role_id;
  end if;

  if v_was_super and v_existing.is_active and (not p_active or not v_role.is_super) then
    select count(*) into v_supers_left
    from public.admin_users au
    join public.admin_roles r on r.id = au.role_id
    where au.is_active and r.is_super and au.profile_id <> v_profile_id;

    if v_supers_left = 0 then
      return 'last_super_admin';
    end if;
  end if;

  if v_existing.profile_id is null then
    if not p_active then
      return 'not_a_member';
    end if;

    insert into public.admin_users (profile_id, role_id, is_active, granted_by, granted_at, note)
    values (v_profile_id, v_role.id, true, p_actor_id, now(), v_reason);
  else
    update public.admin_users
       set role_id    = v_role.id,
           is_active  = p_active,
           granted_by = case when p_active and not v_existing.is_active then p_actor_id else v_existing.granted_by end,
           granted_at = case when p_active and not v_existing.is_active then now() else v_existing.granted_at end,
           revoked_by = case when p_active then null else p_actor_id end,
           revoked_at = case when p_active then null else now() end,
           note       = v_reason
     where profile_id = v_profile_id;
  end if;

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id,
    case when not p_active then 'admin.revoke'
         when v_existing.profile_id is null then 'admin.grant'
         else 'admin.update' end,
    'profiles', v_profile_id, v_reason,
    case when v_existing.profile_id is null then null
         else jsonb_build_object('role_id', v_existing.role_id, 'is_active', v_existing.is_active) end,
    jsonb_build_object('role', v_role.code, 'is_active', p_active)
  );

  return case when not p_active then 'revoked' when v_existing.profile_id is null then 'granted' else 'updated' end;
end;
$$;

-- ----------------------------------------------------------------------------
-- Analytics: spec §7's six numbers, over the last p_days.
--
-- Money figures come back null unless the caller holds view_finance, so a
-- support account sees the marketplace's health without seeing the books.
-- ----------------------------------------------------------------------------

create or replace function public.console_metrics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days    integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since   timestamptz := now() - make_interval(days => v_days);
  v_finance boolean := public.admin_can('view_finance'::public.admin_permission);
  v_result  jsonb;
begin
  if not public.is_admin() then
    return null;
  end if;

  select jsonb_build_object(
    'days', v_days,
    'jobs_posted', (select count(*) from public.jobs j where j.published_at >= v_since),
    'jobs_completed', (select count(*) from public.jobs j where j.completed_at >= v_since),
    'jobs_assigned', (select count(*) from public.jobs j where j.assigned_at >= v_since),
    'median_hours_to_assign', (
      select round((percentile_cont(0.5) within group (
               order by extract(epoch from (j.assigned_at - j.published_at)) / 3600))::numeric, 1)
      from public.jobs j
      where j.assigned_at >= v_since and j.published_at is not null
    ),
    'disputes_opened', (select count(*) from public.disputes d where d.opened_at >= v_since),
    'freelancers_with_a_job', (
      select count(*) from public.worker_profiles wp where wp.jobs_completed >= 1
    ),
    'freelancers_with_repeat', (
      select count(*) from public.worker_profiles wp where wp.jobs_completed >= 2
    ),
    'clients_with_a_job', (
      select count(*) from public.client_profiles cp where cp.jobs_posted >= 1
    ),
    'clients_with_repeat', (
      select count(*) from public.client_profiles cp where cp.jobs_posted >= 2
    ),
    'gmv_paise', case when v_finance then (
      select coalesce(sum(f.budget_paise), 0)
      from public.job_financials f
      join public.jobs j on j.id = f.job_id
      where j.completed_at >= v_since
    ) end,
    'commission_paise', case when v_finance then (
      select coalesce(sum(f.platform_gross_paise), 0)
      from public.job_financials f
      join public.jobs j on j.id = f.job_id
      where j.completed_at >= v_since
    ) end
  ) into v_result;

  return v_result;
end;
$$;

-- ----------------------------------------------------------------------------
-- Grants
-- ----------------------------------------------------------------------------

revoke execute on function public.retry_failed_refund(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.resolve_report(uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.save_category(uuid, uuid, text, text, text, public.category_status, integer, integer, integer, text)
  from public, anon, authenticated;
revoke execute on function public.update_platform_setting(uuid, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.set_console_member(uuid, text, text, boolean, text) from public, anon, authenticated;

grant execute on function public.retry_failed_refund(uuid, uuid, text) to service_role;
grant execute on function public.resolve_report(uuid, uuid, text, text) to service_role;
grant execute on function public.save_category(uuid, uuid, text, text, text, public.category_status, integer, integer, integer, text)
  to service_role;
grant execute on function public.update_platform_setting(uuid, text, jsonb, text) to service_role;
grant execute on function public.set_console_member(uuid, text, text, boolean, text) to service_role;

revoke execute on function public.list_console_team() from public, anon;
revoke execute on function public.list_console_roles() from public, anon;
revoke execute on function public.console_metrics(integer) from public, anon;
grant execute on function public.list_console_team() to authenticated;
grant execute on function public.list_console_roles() to authenticated;
grant execute on function public.console_metrics(integer) to authenticated;
