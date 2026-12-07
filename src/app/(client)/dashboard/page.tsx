import type { Metadata } from "next";
import Link from "next/link";

import { ProjectBrowser } from "@/components/jobs/ProjectBrowser";
import { Alert } from "@/components/ui/Alert";
import { requireRole } from "@/lib/auth/session";
import { JOB_ROUTES } from "@/lib/constants/jobs";
import { loadClientJobs } from "@/lib/jobs/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard · Zevi" };

/**
 * Spec §5 puts active jobs, work awaiting review, past jobs, payments and
 * receipts here. Posting exists now, so the job list is real; payments and
 * receipts arrive with the money work.
 */
export default async function ClientDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ posted?: string }>;
}) {
  const context = await requireRole("client");
  const supabase = await createClient();

  const [{ posted }, jobs] = await Promise.all([
    searchParams,
    loadClientJobs(supabase, context.user.id),
  ]);

  const justPosted = posted ? jobs.find((job) => job.id === posted) : undefined;
  const drafts = jobs.filter((job) => job.status === "draft");

  return (
    <div className="space-y-8">
      {justPosted ? (
        <Alert tone="success">
          {justPosted.status === "pending_moderation"
            ? "Posted. We're checking this one over first — you'll hear from us shortly, and workers see it as soon as we're done."
            : "Posted. Workers in this category can see it now, and we'll tell you as soon as someone opts in."}
        </Alert>
      ) : null}

      <div className="workspace-banner">
        <div className="space-y-2">
          <p className="workspace-eyebrow">YOUR IDEAS, IN GOOD HANDS</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back, {context.profile.display_name ?? context.profile.full_name}.
          </h1>
          <p className="text-muted text-sm">
            {jobs.length === 0
              ? "Post your first job — it's free, and you only pay once you've picked someone."
              : `${jobs.length} ${jobs.length === 1 ? "job" : "jobs"}${drafts.length > 0 ? `, ${drafts.length} still in draft` : ""}.`}
          </p>
        </div>

        <Link href={JOB_ROUTES.post} className="action-link">
          Post a project <span aria-hidden="true">↗</span>
        </Link>
      </div>

      <section className="space-y-3"><h2 className="font-medium">Recent project activity</h2>
      <p className="text-muted text-xs">A snapshot of your {jobs.length} most recently updated projects.</p>
      <dl className="workspace-stats" aria-label="Recent project overview">
        {[
          { label: "In progress", value: jobs.filter(job => ["assigned", "revision_requested"].includes(job.status)).length },
          { label: "Ready to review", value: jobs.filter(job => job.status === "delivered").length },
          { label: "Completed", value: jobs.filter(job => job.status === "completed").length },
          { label: "Saved drafts", value: drafts.length },
        ].map(stat => <div key={stat.label} className="workspace-stat"><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
      </dl></section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Your projects</h2>
        <ProjectBrowser jobs={jobs} />
      </section>
    </div>
  );
}
