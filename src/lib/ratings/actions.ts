"use server";

/**
 * Leaving a rating — spec §5 (mandatory for clients, optional for workers,
 * blind both ways, 1–5 stars plus three quick tags).
 *
 * The rater is the session, never the payload. The write goes through
 * `submit_job_rating()` with the service-role key because INSERT on `ratings`
 * is revoked from `authenticated`: the grace-window rule and the recompute
 * that feeds the shortlist have to happen in the same transaction as the row.
 */

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { JOB_ROUTES } from "@/lib/constants/jobs";
import { WORKER_ROUTES } from "@/lib/constants/workers";
import type { SubmitRatingResult } from "@/lib/ratings/types";
import { describeRatingStatus, parseRatingInput } from "@/lib/ratings/validation";
import { createServiceRoleClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitRating(input: {
  jobId: string;
  stars: unknown;
  tagCodes: unknown;
  comment: unknown;
}): Promise<SubmitRatingResult> {
  const { user } = await requireUser();

  if (typeof input.jobId !== "string" || !UUID_PATTERN.test(input.jobId)) {
    return { ok: false, error: "That job doesn't exist." };
  }

  const parsed = parseRatingInput(input);
  if (!parsed.ok) return parsed;

  const admin = createServiceRoleClient();
  const { data: status, error } = await admin.rpc("submit_job_rating", {
    p_job_id: input.jobId,
    p_rater_id: user.id,
    p_stars: parsed.value.stars,
    p_tag_codes: parsed.value.tagCodes,
    ...(parsed.value.comment ? { p_comment: parsed.value.comment } : {}),
  });

  if (error) {
    console.error(`[ratings] submit_job_rating ${input.jobId} failed ${error.code ?? "?"}: ${error.message}`);
    return { ok: false, error: "We couldn't save that rating. Try again." };
  }

  const message = describeRatingStatus(String(status));
  if (message) return { ok: false, error: message };

  revalidatePath(JOB_ROUTES.review(input.jobId));
  revalidatePath(WORKER_ROUTES.deliver(input.jobId));
  revalidatePath(JOB_ROUTES.dashboard);

  return { ok: true };
}
