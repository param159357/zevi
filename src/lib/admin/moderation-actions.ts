"use server";

/**
 * Deciding a held job (spec §5's "Other" queue and spec §10's first-big-job
 * review). The decision itself is `review_job_moderation()`, which re-checks
 * manage_users from the actor id, locks the job, and writes the moderation
 * row, the job event and the audit log in one transaction. This file gives a
 * sentence instead of a status code, and never takes the actor from the form.
 */

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin/session";
import { MODERATION_REASON_LABELS } from "@/lib/admin/labels";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

type ModerationReason = Database["public"]["Enums"]["moderation_reason"];

export type ModerationFormState = { status: "idle" | "error" | "done"; message: string | null };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MESSAGES: Record<string, string> = {
  invalid_decision: "Choose approve or reject.",
  note_required: "Write a short note. It goes in the audit log.",
  reason_required: "Choose a reason for the rejection.",
  forbidden: "You no longer have permission to moderate jobs.",
  not_found: "That item is no longer in the queue.",
  already_decided: "Someone has already decided this one. Reload the queue.",
  job_not_held: "This job is no longer waiting for review.",
  category_required: "Choose a category before approving a job posted as “Other”.",
  category_inactive: "That category is not active. Choose another.",
  deadline_passed: "The client's deadline has already passed. Reject it, or ask them to repost.",
};

export async function reviewModeration(
  _previous: ModerationFormState,
  formData: FormData,
): Promise<ModerationFormState> {
  const context = await requireAdmin("manage_users");

  const moderationId = String(formData.get("moderationId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const reasonRaw = String(formData.get("reason") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");

  if (!UUID_PATTERN.test(moderationId)) {
    return { status: "error", message: MESSAGES.not_found };
  }
  if (decision !== "approve" && decision !== "reject") {
    return { status: "error", message: MESSAGES.invalid_decision };
  }
  if (note.length < 3) {
    return { status: "error", message: MESSAGES.note_required };
  }

  const reason = reasonRaw in MODERATION_REASON_LABELS ? (reasonRaw as ModerationReason) : null;
  if (decision === "reject" && !reason) {
    return { status: "error", message: MESSAGES.reason_required };
  }

  const admin = createServiceRoleClient();
  const { data, error } = await admin.rpc("review_job_moderation", {
    p_moderation_id: moderationId,
    p_actor_id: context.user.id,
    p_decision: decision,
    p_note: note,
    ...(decision === "reject" && reason ? { p_reason: reason } : {}),
    ...(decision === "approve" && UUID_PATTERN.test(categoryId) ? { p_category_id: categoryId } : {}),
  });

  if (error) {
    console.error(`[moderation] review_job_moderation ${moderationId} failed ${error.code ?? "?"}: ${error.message}`);
    return { status: "error", message: "We couldn't save that decision. Try again." };
  }

  const status = String(data);
  if (status !== "approved" && status !== "rejected") {
    return { status: "error", message: MESSAGES[status] ?? "We couldn't save that decision. Try again." };
  }

  revalidatePath(ADMIN_ROUTES.moderation);
  revalidatePath(ADMIN_ROUTES.home);
  revalidatePath(ADMIN_ROUTES.projects);

  return {
    status: "done",
    message: status === "approved" ? "Approved. Freelancers can see it now." : "Rejected.",
  };
}
