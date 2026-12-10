/**
 * Console labels and small shared types — plain data with no server imports,
 * so Client Components (the moderation form) can use them too.
 */

import type { Database } from "@/types/database.types";

type JobStatus = Database["public"]["Enums"]["job_status"];
type ModerationReason = Database["public"]["Enums"]["moderation_reason"];
type ModerationTrigger = Database["public"]["Enums"]["moderation_trigger"];

export type CategoryOption = { id: string; name: string };

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: "Draft",
  pending_moderation: "In review",
  open: "Open",
  assigned: "In progress",
  delivered: "Delivered",
  revision_requested: "Revision requested",
  disputed: "Disputed",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
  rejected: "Rejected",
};

export const MODERATION_TRIGGER_LABELS: Record<ModerationTrigger, string> = {
  other_category: "Posted as “Other”",
  first_high_value_job: "Client's first job above ₹2,000",
  user_report: "Reported by a user",
  keyword_flag: "Keyword flag",
  random_audit: "Random audit",
  risk_score: "Risk score",
};

export const MODERATION_REASON_LABELS: Record<ModerationReason, string> = {
  academic_submission: "Academic submission",
  credential_sharing: "Needs someone's login",
  adult_content: "Adult content",
  impersonation: "Impersonation",
  illegal_or_harmful: "Illegal or harmful",
  copyright_infringement: "Copyright infringement",
  deceptive_material: "Deceptive material",
  other: "Other",
};

