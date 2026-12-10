/**
 * The rating panel's reads — spec §5 "Ratings" and §6 "Rating maths".
 *
 * Runs under the caller's own client, so 0014's `ratings are blind until
 * revealed` policy decides what comes back: always the viewer's own rating,
 * the other side's only after the reveal. Nothing here has to remember to hide
 * anything, which is the point of putting blindness in a policy.
 */

import { RATING_WINDOW_DAYS } from "@/lib/constants/ratings";
import type { RatingSnapshot, RatingState, RatingTag } from "@/lib/ratings/types";
import { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

const RATEABLE_STATUSES = new Set(["completed", "cancelled"]);
const DAY_MS = 24 * 60 * 60 * 1000;

export async function loadRatingState(
  supabase: ServerSupabaseClient,
  jobId: string,
  viewerId: string,
): Promise<RatingState | null> {
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, status, client_id, assigned_worker_id, completed_at, cancelled_at")
    .eq("id", jobId)
    .maybeSingle();

  if (jobError) {
    console.error(`[ratings] could not read job ${jobId}: ${jobError.message}`);
    return null;
  }
  if (!job || !job.assigned_worker_id) return null;

  const isClient = job.client_id === viewerId;
  const isWorker = job.assigned_worker_id === viewerId;
  if (!isClient && !isWorker) return null;

  const direction = isClient ? "client_to_worker" : "worker_to_client";
  const counterpartId = isClient ? job.assigned_worker_id : job.client_id;

  const [{ data: ratings, error: ratingsError }, { data: tags }, { data: counterpart }] =
    await Promise.all([
      supabase
        .from("ratings")
        .select("id, direction, stars, comment, created_at, rating_tag_selections(rating_tags(label))")
        .eq("job_id", jobId),
      supabase
        .from("rating_tags")
        .select("code, label, sentiment, position")
        .eq("direction", direction)
        .order("position"),
      supabase
        .from("public_profiles")
        .select("display_name")
        .eq("profile_id", counterpartId)
        .maybeSingle(),
    ]);

  if (ratingsError) {
    console.error(`[ratings] could not read ratings for ${jobId}: ${ratingsError.message}`);
  }

  const snapshot = (row: NonNullable<typeof ratings>[number]): RatingSnapshot => ({
    stars: row.stars,
    comment: row.comment,
    createdAt: row.created_at,
    tagLabels: (row.rating_tag_selections ?? [])
      .map((selection) => selection.rating_tags?.label)
      .filter((label): label is string => typeof label === "string"),
  });

  const mineRow = (ratings ?? []).find((row) => row.direction === direction);
  const theirsRow = (ratings ?? []).find((row) => row.direction !== direction);

  const endedAt = job.completed_at ?? job.cancelled_at;
  const windowEndsAt = endedAt
    ? new Date(new Date(endedAt).getTime() + RATING_WINDOW_DAYS * DAY_MS).toISOString()
    : null;
  const windowOpen = windowEndsAt === null || Date.now() <= new Date(windowEndsAt).getTime();

  return {
    jobId,
    direction,
    counterpartName: counterpart?.display_name ?? (isClient ? "your freelancer" : "your client"),
    jobEnded: RATEABLE_STATUSES.has(job.status),
    canRate: RATEABLE_STATUSES.has(job.status) && windowOpen && !mineRow,
    windowEndsAt,
    mine: mineRow ? snapshot(mineRow) : null,
    theirs: theirsRow ? snapshot(theirsRow) : null,
    tags: (tags ?? []).map(
      (tag): RatingTag => ({ code: tag.code, label: tag.label, sentiment: tag.sentiment }),
    ),
  };
}
