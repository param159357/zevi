import type { Metadata } from "next";
import Link from "next/link";

import { Badge, PageHeader, Pager, toneForStatus } from "@/components/admin/ConsoleBits";
import { EmptyState } from "@/components/ui/EmptyState";
import { JOB_STATUS_LABELS, parseJobStatus, searchProjects } from "@/lib/admin/console";
import { requireAnyAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/format";
import { formatPaiseCompact } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Projects · Zevi console" };

/**
 * Every job on the platform (spec §16's "job and transaction list"). Any
 * console member may open it: `jobs` is readable on is_admin(), and a job's
 * title and status are what every role needs to answer "where is this one?".
 * Drafts are hidden unless asked for — they are clients' unfinished notes.
 */
export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAnyAdmin();
  const supabase = await createClient();

  const params = await searchParams;
  const term = (params.q ?? "").trim();
  const status = parseJobStatus(params.status);
  const page = Number(params.page ?? "1");

  const result = await searchProjects(supabase, { term, status, page });

  const hrefFor = (target: number) => {
    const query = new URLSearchParams();
    if (term) query.set("q", term);
    if (status) query.set("status", status);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${ADMIN_ROUTES.projects}?${text}` : ADMIN_ROUTES.projects;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`${result.total} ${result.total === 1 ? "project" : "projects"}${status ? ` · ${JOB_STATUS_LABELS[status]}` : ""}`}
      />

      <form method="get" className="flex flex-wrap gap-2">
        <input
          type="search"
          name="q"
          defaultValue={term}
          placeholder="Search by title or project ID"
          aria-label="Search projects"
          className="bg-surface border-border-strong focus-visible:ring-accent min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Filter by status"
          className="bg-surface border-border-strong rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All except drafts</option>
          {Object.entries(JOB_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="action-link">
          Search
        </button>
      </form>

      {result.rows.length === 0 ? (
        <EmptyState icon="briefcase" title="No projects found" description="Try another search or status." />
      ) : (
        <div className="border-border overflow-x-auto rounded-xl border bg-surface">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Budget</th>
                <th>Client</th>
                <th>Freelancer</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.id}>
                  <td className="max-w-[320px]">
                    <Link href={ADMIN_ROUTES.project(row.id)} className="font-medium hover:underline">
                      {row.title}
                    </Link>
                    <p className="text-muted text-xs">{row.categoryName ?? "Other"}</p>
                  </td>
                  <td>
                    <Badge tone={toneForStatus(row.status)}>{JOB_STATUS_LABELS[row.status]}</Badge>
                  </td>
                  <td className="tabular-nums">{row.budgetPaise !== null ? formatPaiseCompact(row.budgetPaise) : "—"}</td>
                  <td>{row.clientName}</td>
                  <td>{row.freelancerName ?? <span className="text-muted">—</span>}</td>
                  <td className="text-muted whitespace-nowrap">{formatDate(row.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager page={result.page} pageCount={result.pageCount} hrefFor={hrefFor} />
    </div>
  );
}
