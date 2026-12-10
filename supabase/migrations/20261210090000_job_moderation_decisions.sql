-- ============================================================================
-- Zevi — deciding a held job
--
-- publish_job() (0022) sends two kinds of job to `pending_moderation` and
-- writes a `job_moderation` row for each: an "Other" category post (spec §5)
-- and a client's first job above `job.manual_review_above_paise` (spec §10,
-- the chargeback rule). Nothing could move either out again: the queue filled
-- and the jobs sat there, invisible to freelancers, forever.
--
-- review_job_moderation() is the decision, in one transaction:
--   approve → the job goes `open`, gets a fresh open window, and an "Other"
--             post is filed under the category the reviewer chose;
--   reject  → the job goes `rejected` with a spec §13 reason.
-- Either way the moderation row is stamped, a job event is written, and the
-- audit log records who decided and why. Service-role only, and the
-- permission is looked up from the actor id, as every console decision does.
-- ============================================================================

create or replace function public.review_job_moderation(
  p_moderation_id uuid,
  p_actor_id      uuid,
  p_decision      text,
  p_note          text,
  p_reason        public.moderation_reason default null,
  p_category_id   uuid default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mod         public.job_moderation%rowtype;
  v_job         public.jobs%rowtype;
  v_note        text := nullif(btrim(p_note), '');
  v_expiry_days integer := public.setting_int('job.open_expiry_days', 7);
  v_category    uuid;
  v_new_status  public.job_status;
begin
  if p_decision not in ('approve', 'reject') then
    return 'invalid_decision';
  end if;

  if v_note is null or char_length(v_note) < 3 then
    return 'note_required';
  end if;

  if p_decision = 'reject' and p_reason is null then
    return 'reason_required';
  end if;

  -- Under the service-role key auth.uid() is null, so admin_can() would answer
  -- false for a super admin. job_moderation is readable on manage_users, so
  -- that is the permission that decides it too.
  if not exists (
    select 1
    from public.admin_users au
    join public.admin_roles r on r.id = au.role_id
    where au.profile_id = p_actor_id
      and au.is_active
      and (r.is_super or 'manage_users' = any (r.permissions))
  ) then
    return 'forbidden';
  end if;

  select * into v_mod from public.job_moderation m where m.id = p_moderation_id;
  if not found then
    return 'not_found';
  end if;

  -- Lock order: jobs first, as everywhere else.
  select * into v_job from public.jobs j where j.id = v_mod.job_id for update;
  select * into v_mod from public.job_moderation m where m.id = p_moderation_id for update;

  if v_mod.status not in ('pending'::public.moderation_status, 'escalated'::public.moderation_status) then
    return 'already_decided';
  end if;

  if v_job.status <> 'pending_moderation'::public.job_status then
    return 'job_not_held';
  end if;

  if p_decision = 'approve' then
    v_category := coalesce(p_category_id, v_job.category_id);

    if v_category is null then
      return 'category_required';
    end if;

    if not exists (
      select 1 from public.categories c
      where c.id = v_category and c.status = 'active'::public.category_status
    ) then
      return 'category_inactive';
    end if;

    if v_job.deadline_at is not null and v_job.deadline_at <= now() then
      return 'deadline_passed';
    end if;

    v_new_status := 'open'::public.job_status;

    update public.jobs
       set status          = v_new_status,
           category_id     = v_category,
           posted_as_other = false,
           expires_at      = now() + make_interval(days => v_expiry_days)
     where id = v_job.id;

    update public.job_classifications c
       set status               = 'resolved'::public.classification_status,
           resolved_category_id = v_category,
           resolved_by          = p_actor_id,
           resolved_at          = now()
     where c.job_id = v_job.id
       and c.status = 'admin_review'::public.classification_status;
  else
    v_new_status := 'rejected'::public.job_status;

    update public.jobs
       set status = v_new_status
     where id = v_job.id;
  end if;

  update public.job_moderation
     set status      = case when p_decision = 'approve'
                            then 'approved'::public.moderation_status
                            else 'rejected'::public.moderation_status end,
         reason      = case when p_decision = 'reject' then p_reason else null end,
         note        = v_note,
         reviewed_by = p_actor_id,
         reviewed_at = now(),
         updated_at  = now()
   where id = v_mod.id;

  insert into public.job_events (job_id, actor_id, actor_role, event_type, from_status, to_status, metadata)
  values (
    v_job.id, p_actor_id, 'admin'::public.party_role,
    case when p_decision = 'approve' then 'job.moderation_approved' else 'job.moderation_rejected' end,
    'pending_moderation'::public.job_status, v_new_status,
    jsonb_build_object('moderation_id', v_mod.id, 'trigger', v_mod.trigger, 'reason', p_reason,
                       'category_id', v_category)
  );

  insert into public.admin_audit_log (admin_id, action, target_table, target_id, reason, before_state, after_state)
  values (
    p_actor_id,
    case when p_decision = 'approve' then 'job.moderation.approve' else 'job.moderation.reject' end,
    'jobs', v_job.id, v_note,
    jsonb_build_object('status', v_job.status, 'category_id', v_job.category_id,
                       'posted_as_other', v_job.posted_as_other),
    jsonb_build_object('status', v_new_status, 'category_id', coalesce(v_category, v_job.category_id),
                       'reason', p_reason)
  );

  return case when p_decision = 'approve' then 'approved' else 'rejected' end;
end;
$$;

comment on function public.review_job_moderation is
  'Approves (job → open) or rejects (job → rejected) a held job, stamping the '
  'moderation row, the job event and the audit log in one transaction. '
  'Requires manage_users, looked up from p_actor_id. service_role only.';

revoke execute on function public.review_job_moderation(uuid, uuid, text, text, public.moderation_reason, uuid)
  from public, anon, authenticated;
grant execute on function public.review_job_moderation(uuid, uuid, text, text, public.moderation_reason, uuid)
  to service_role;
