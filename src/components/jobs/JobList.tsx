import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

import { EDITABLE_JOB_STATUSES, JOB_ROUTES, REVIEWABLE_JOB_STATUSES } from "@/lib/constants/jobs";
import type { ClientJobSummary } from "@/lib/jobs/queries";
import type { JobStatus } from "@/lib/jobs/types";
import { formatDate } from "@/lib/utils/format";
import { formatPaiseCompact } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

/** Plain words. A client should never have to learn our enum. */
const STATUS_LABELS: Record<JobStatus, string> = {
  draft: "Draft",
  pending_moderation: "With us for review",
  open: "Open for opt-ins",
  assigned: "In progress",
  delivered: "Waiting on your review",
  revision_requested: "Revision requested",
  disputed: "In dispute",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
  rejected: "Not accepted",
};

const STATUS_TONES: Partial<Record<JobStatus, string>> = {
  draft: "text-muted",
  delivered: "text-accent",
  disputed: "text-danger",
  completed: "text-success",
};

export function JobList({ jobs }: { jobs: ClientJobSummary[] }) {
  if (jobs.length === 0) {
    return (
      <EmptyState title="Let’s bring that idea to life." description="Start with a brief, set your budget, and connect with people who can make it happen. Posting is free." href={JOB_ROUTES.post} action="Post your first project" />
    );
  }

  return (
    <ul className="project-list">
      {jobs.map((job) => {
        const editable = (EDITABLE_JOB_STATUSES as readonly string[]).includes(job.status);
        // The shortlist is worth a link once there is something on it: someone
        // to pick, or someone already picked (spec §5).
        const shortlist = job.optInCount > 0 || job.assignedWorkerId !== null;

        return (
          <li key={job.id} className="flex items-start justify-between gap-4 px-4 py-3">
            <div className="min-w-0 space-y-1">
              {editable ? (
                <Link
                  href={JOB_ROUTES.edit(job.id)}
                  className="hover:text-accent block truncate text-sm font-medium underline-offset-2 hover:underline"
                >
                  {job.title || "Untitled draft"}
                </Link>
              ) : (
                <p className="truncate text-sm font-medium">{job.title || "Untitled"}</p>
              )}

              <p className="text-muted text-xs">
                {[
                  job.postedAsOther ? "Uncategorised" : job.categoryName,
                  job.budgetPaise != null ? formatPaiseCompact(job.budgetPaise) : null,
                  job.deadlineAt ? `due ${formatDate(job.deadlineAt)}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Nothing filled in yet"}
              </p>

              {shortlist ? (
                <Link
                  href={JOB_ROUTES.shortlist(job.id)}
                  className="hover:text-accent text-accent block text-xs underline-offset-2 hover:underline"
                >
                  {job.assignedWorkerId !== null
                    ? "See who you picked"
                    : `${job.optInCount} interested — pick one`}
                </Link>
              ) : null}

              {/* The second link a job earns, once there is work to look at.
                  'delivered' is the one that needs a decision, and it is the
                  one with a clock running against it (spec §5). */}
              {(REVIEWABLE_JOB_STATUSES as readonly string[]).includes(job.status) ? (
                <Link
                  href={JOB_ROUTES.review(job.id)}
                  className="hover:text-accent text-accent block text-xs underline-offset-2 hover:underline"
                >
                  {job.status === "delivered"
                    ? "Review the work"
                    : job.status === "completed"
                      ? "See what was delivered"
                      : "See how it's going"}
                </Link>
              ) : null}
            </div>

            <span
              className={cn(
                "project-status shrink-0",
                STATUS_TONES[job.status] ?? "text-foreground",
              )}
            >
              {STATUS_LABELS[job.status]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
