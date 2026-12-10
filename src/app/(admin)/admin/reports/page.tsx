import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm, Field, INPUT_CLASS } from "@/components/admin/ActionForm";
import { Badge, PageHeader, toneForStatus } from "@/components/admin/ConsoleBits";
import { EmptyState } from "@/components/ui/EmptyState";
import { loadReports, type ReportItem } from "@/lib/admin/console-two";
import { resolveReportAction } from "@/lib/admin/console-two-actions";
import { adminCan, requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Reports · Zevi console" };

const REASON_LABELS: Record<string, string> = {
  abuse: "Abuse",
  plagiarism: "Plagiarism",
  off_platform_contact: "Off-platform contact",
  impersonation: "Impersonation",
  prohibited_work: "Prohibited work",
  spam: "Spam",
  other: "Other",
};

/**
 * User reports (spec §7): abuse, plagiarism, off-platform contact and
 * impersonation. Closing a report records the decision; a warning or a
 * suspension is applied from the reported person's Users page, which writes
 * its own audit row.
 */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireAdmin("resolve_reports");
  const supabase = await createClient();
  const { view } = await searchParams;
  const showClosed = view === "closed";

  const [reports, canManageUsers] = await Promise.all([
    loadReports(supabase, !showClosed),
    adminCan("manage_users"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description={showClosed ? "Closed reports, newest first." : `${reports.length} open, oldest first.`}
        action={
          <Link
            href={showClosed ? ADMIN_ROUTES.reports : `${ADMIN_ROUTES.reports}?view=closed`}
            className="text-accent text-sm hover:underline"
          >
            {showClosed ? "Show open reports" : "Show closed reports"}
          </Link>
        }
      />

      {reports.length === 0 ? (
        <EmptyState
          icon="check-circle"
          title={showClosed ? "No closed reports" : "Nothing reported"}
          description="Reports from clients and freelancers appear here."
        />
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <ReportCard key={report.id} report={report} canManageUsers={canManageUsers} closed={showClosed} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReportCard({ report, canManageUsers, closed }: { report: ReportItem; canManageUsers: boolean; closed: boolean }) {
  const targetHref =
    report.target.kind === "profile" && canManageUsers
      ? ADMIN_ROUTES.user(report.target.id)
      : report.target.kind === "job"
        ? ADMIN_ROUTES.project(report.target.id)
        : null;

  return (
    <li className="border-border grid gap-4 rounded-xl border bg-surface p-5 md:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warn">{REASON_LABELS[report.reason] ?? report.reason}</Badge>
          <Badge tone={toneForStatus(report.status)}>{report.status}</Badge>
          <span className="text-muted text-xs">{formatWhen(report.createdAt)}</span>
        </div>
        <p className="text-sm">
          <span className="text-muted">Reported by</span> {report.reporterName}{" "}
          <span className="text-muted">about</span>{" "}
          {targetHref ? (
            <Link href={targetHref} className="text-accent hover:underline">
              {report.target.label}
            </Link>
          ) : (
            report.target.label
          )}
        </p>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{report.description}</p>
        {report.resolutionNote ? <p className="text-muted text-sm">Note: {report.resolutionNote}</p> : null}
      </div>

      {closed ? null : (
        <ActionForm action={resolveReportAction} submitLabel="Save decision">
          <input type="hidden" name="reportId" value={report.id} />
          <Field label="Outcome">
            <select name="outcome" required defaultValue="actioned" className={INPUT_CLASS}>
              <option value="actioned">Actioned (we did something)</option>
              <option value="dismissed">Dismissed (no problem found)</option>
              <option value="reviewing">Still reviewing</option>
            </select>
          </Field>
        </ActionForm>
      )}
    </li>
  );
}
