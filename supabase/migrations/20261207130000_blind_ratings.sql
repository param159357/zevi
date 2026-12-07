-- ============================================================================
-- Zevi — blind ratings, end to end
--
-- 0014 built the tables, the tags, the blind-until-revealed policy and the
-- trigger that reveals both ratings once both are in. Nothing wrote a rating
-- and nothing turned ratings into the numbers the shortlist sorts on, so every
-- worker read "no rating" forever. This migration is the writer and the maths.
--
--   submit_job_rating()      the only writer — direction, window, grace, tags
--   reveal_expired_ratings() one-sided ratings revealed when the window closes
--   recompute_profile_ratings() the weighted score, public and true
--
-- Spec §6 "Rating maths":
--   * weighted average starting near the platform mean, converging over ~10
--     jobs — a Bayesian prior of `rating.prior_weight` pseudo-ratings at
--     `rating.prior_mean_x100`;
--   * recency-weighted — a rating from the last 90 days counts double;
--   * category-specific — worker_category_stats carries its own score;
--   * grace window — on a worker's first `rating.grace_jobs` jobs a sub-3
--     rating stays off the public record (counts_publicly = false) while
--     worker_state.true_rating, which admins read, includes it.
--
-- Direct INSERT by `authenticated` is revoked: a browser-written rating would
-- skip the grace rule and the recompute. Same reasoning 0030 used for delivery.
-- ============================================================================

insert into public.platform_settings (key, value, value_type, description, is_public) values
  ('rating.prior_mean_x100', '450', 'int',
   'Bayesian prior for ratings, ×100 (4.50). New profiles start near it.', false),
  ('rating.prior_weight', '5', 'int',
   'How many pseudo-ratings the prior is worth. ~10 real ratings dominate it.', false),
  ('rating.window_days', '14', 'int',
   'Days after a job ends that either side may rate; one-sided ratings reveal then.', true),
  ('rating.grace_jobs', '3', 'int',
   'A worker''s first N jobs: sub-3 ratings stay off the public record (spec §6).', false)
on conflict (key) do nothing;

revoke insert on public.ratings from anon, authenticated;
revoke insert on public.rating_tag_selections from anon, authenticated;
drop policy if exists "participants rate the other side" on public.ratings;
drop policy if exists "raters tag their own rating" on public.rating_tag_selections;

-- ----------------------------------------------------------------------------
-- The maths
-- ----------------------------------------------------------------------------

create or replace function public.recompute_profile_ratings(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prior  numeric := public.setting_int('rating.prior_mean_x100', 450)::numeric / 100;
  v_k      numeric := public.setting_int('rating.prior_weight', 5)::numeric;
  v_recent timestamptz := now() - interval '90 days';
  v_score  numeric;
  v_count  integer;
begin
  -- As a worker, public: revealed and counting publicly.
  select round((v_prior * v_k + coalesce(sum(r.stars * case when r.created_at >= v_recent then 2 else 1 end), 0))
               / (v_k + coalesce(sum(case when r.created_at >= v_recent then 2 else 1 end), 0)), 2),
         count(*)
    into v_score, v_count
    from public.ratings r
   where r.ratee_id = p_profile_id
     and r.direction = 'client_to_worker'::public.rating_direction
     and r.revealed_at is not null
     and r.counts_publicly;

  update public.worker_profiles wp
     set rating = case when v_count = 0 then null else v_score end,
         rating_job_count = v_count
   where wp.profile_id = p_profile_id;

  -- As a worker, true: everything revealed, grace or not. Admin-only table.
  select round((v_prior * v_k + coalesce(sum(r.stars * case when r.created_at >= v_recent then 2 else 1 end), 0))
               / (v_k + coalesce(sum(case when r.created_at >= v_recent then 2 else 1 end), 0)), 2),
         count(*)
    into v_score, v_count
    from public.ratings r
   where r.ratee_id = p_profile_id
     and r.direction = 'client_to_worker'::public.rating_direction
     and r.revealed_at is not null;

  update public.worker_state ws
     set true_rating = case when v_count = 0 then null else v_score end
   where ws.profile_id = p_profile_id;

  -- Per category (spec §6: 4.9 at decks and 3.2 at video never blend).
  update public.worker_category_stats s
     set rating = agg.score,
         rating_count = agg.n,
         rating_raw_sum = agg.raw,
         updated_at = now()
    from (
      select c.category_id,
             case when count(r.id) = 0 then null else
               round((v_prior * v_k + coalesce(sum(r.stars * case when r.created_at >= v_recent then 2 else 1 end), 0))
                     / (v_k + coalesce(sum(case when r.created_at >= v_recent then 2 else 1 end), 0)), 2)
             end as score,
             count(r.id)::integer as n,
             coalesce(sum(r.stars), 0)::integer as raw
        from public.worker_category_stats c
        left join public.ratings r
          on r.ratee_id = c.worker_id
         and r.category_id = c.category_id
         and r.direction = 'client_to_worker'::public.rating_direction
         and r.revealed_at is not null
         and r.counts_publicly
       where c.worker_id = p_profile_id
       group by c.category_id
    ) agg
   where s.worker_id = p_profile_id
     and s.category_id = agg.category_id;

  -- As a client. No grace window on this side.
  select round((v_prior * v_k + coalesce(sum(r.stars * case when r.created_at >= v_recent then 2 else 1 end), 0))
               / (v_k + coalesce(sum(case when r.created_at >= v_recent then 2 else 1 end), 0)), 2),
         count(*)
    into v_score, v_count
    from public.ratings r
   where r.ratee_id = p_profile_id
     and r.direction = 'worker_to_client'::public.rating_direction
     and r.revealed_at is not null;

  update public.client_profiles cp
     set rating = case when v_count = 0 then null else v_score end,
         rating_job_count = v_count
   where cp.profile_id = p_profile_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- The writer
-- ----------------------------------------------------------------------------

create or replace function public.submit_job_rating(
  p_job_id    uuid,
  p_rater_id  uuid,
  p_stars     integer,
  p_tag_codes text[] default '{}',
  p_comment   text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job        public.jobs%rowtype;
  v_direction  public.rating_direction;
  v_ratee      uuid;
  v_ended_at   timestamptz;
  v_window     integer := public.setting_int('rating.window_days', 14);
  v_grace      integer := public.setting_int('rating.grace_jobs', 3);
  v_public     boolean := true;
  v_rating_id  uuid;
  v_revealed   timestamptz;
  v_tag_ids    uuid[];
  v_codes      text[] := coalesce(p_tag_codes, '{}');
begin
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    return 'invalid_stars';
  end if;
  if p_comment is not null and char_length(p_comment) > 500 then
    return 'comment_too_long';
  end if;
  if cardinality(v_codes) > 3 then
    return 'too_many_tags';
  end if;

  select * into v_job from public.jobs j where j.id = p_job_id for update;
  if not found then
    return 'not_found';
  end if;

  if v_job.assigned_worker_id is null then
    return 'not_rateable';
  end if;

  if p_rater_id = v_job.client_id then
    v_direction := 'client_to_worker'::public.rating_direction;
    v_ratee := v_job.assigned_worker_id;
  elsif p_rater_id = v_job.assigned_worker_id then
    v_direction := 'worker_to_client'::public.rating_direction;
    v_ratee := v_job.client_id;
  else
    return 'forbidden';
  end if;

  if v_job.status not in ('completed'::public.job_status, 'cancelled'::public.job_status) then
    return 'not_rateable';
  end if;

  v_ended_at := coalesce(v_job.completed_at, v_job.cancelled_at);
  if v_ended_at is not null and now() > v_ended_at + make_interval(days => v_window) then
    return 'window_closed';
  end if;

  if exists (select 1 from public.ratings r where r.job_id = p_job_id and r.direction = v_direction) then
    return 'already_rated';
  end if;

  if cardinality(v_codes) > 0 then
    select array_agg(t.id) into v_tag_ids
      from public.rating_tags t
     where t.code = any (v_codes) and t.direction = v_direction and t.is_active;
    if coalesce(cardinality(v_tag_ids), 0) <> cardinality(v_codes) then
      return 'invalid_tags';
    end if;
  end if;

  -- Grace window (spec §6): a new worker's sub-3 ratings stay off the public
  -- record. jobs_completed already includes this job when it completed.
  if v_direction = 'client_to_worker'::public.rating_direction and p_stars < 3 then
    if coalesce((select wp.jobs_completed from public.worker_profiles wp
                  where wp.profile_id = v_ratee), 0) <= v_grace then
      v_public := false;
      update public.worker_state ws
         set low_ratings_in_grace = ws.low_ratings_in_grace + 1
       where ws.profile_id = v_ratee;
    end if;
  end if;

  insert into public.ratings (job_id, rater_id, ratee_id, direction, category_id, stars, comment, counts_publicly)
  values (p_job_id, p_rater_id, v_ratee, v_direction, v_job.category_id, p_stars,
          nullif(btrim(p_comment), ''), v_public)
  returning id into v_rating_id;

  if v_tag_ids is not null then
    insert into public.rating_tag_selections (rating_id, tag_id)
    select v_rating_id, unnest(v_tag_ids);
  end if;

  -- 0014's trigger reveals both once both are in. If it did, the numbers move.
  select r.revealed_at into v_revealed from public.ratings r where r.id = v_rating_id;
  if v_revealed is not null then
    perform public.recompute_profile_ratings(v_job.client_id);
    perform public.recompute_profile_ratings(v_job.assigned_worker_id);
  end if;

  insert into public.job_events (job_id, actor_id, actor_role, event_type, metadata)
  values (
    p_job_id, p_rater_id,
    case when v_direction = 'client_to_worker'::public.rating_direction
         then 'client'::public.party_role else 'worker'::public.party_role end,
    'job.rated',
    jsonb_build_object('direction', v_direction, 'revealed', v_revealed is not null)
  );

  return 'rated';
end;
$$;

-- ----------------------------------------------------------------------------
-- The sweep: a rating nobody answered is revealed when the window closes, so
-- one side's silence cannot hide the other side's verdict forever.
-- ----------------------------------------------------------------------------

create or replace function public.reveal_expired_ratings()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window integer := public.setting_int('rating.window_days', 14);
  v_ids    uuid[];
  v_id     uuid;
begin
  with revealed as (
    update public.ratings r
       set revealed_at = now()
     where r.revealed_at is null
       and r.created_at < now() - make_interval(days => v_window)
    returning r.ratee_id
  )
  select array_agg(distinct rv.ratee_id) into v_ids from revealed rv;

  if v_ids is null then
    return 0;
  end if;

  foreach v_id in array v_ids loop
    perform public.recompute_profile_ratings(v_id);
  end loop;

  return cardinality(v_ids);
end;
$$;

revoke execute on function public.recompute_profile_ratings(uuid) from public, anon, authenticated;
revoke execute on function public.submit_job_rating(uuid, uuid, integer, text[], text) from public, anon, authenticated;
revoke execute on function public.reveal_expired_ratings() from public, anon, authenticated;
grant execute on function public.recompute_profile_ratings(uuid) to service_role;
grant execute on function public.submit_job_rating(uuid, uuid, integer, text[], text) to service_role;
grant execute on function public.reveal_expired_ratings() to service_role;
