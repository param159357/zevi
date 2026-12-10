import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge, Fact, PageHeader, toneForStatus } from "@/components/admin/ConsoleBits";
import { JOB_STATUS_LABELS, loadProjectDetail } from "@/lib/admin/console";
import { adminCan, requireAnyAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatWhen, jobReference } from "@/lib/utils/format";
import { formatPaise, formatPaiseCompact } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Project · Zevi console" };

/** One job, whole: the brief, the people, the money and every event. */
export default async function ProjectDetailPage({ params }: { params: Promise<{ jobId: string }> }) {
  await requireAnyAdmin();
  const supabase = await createClient();
  const { jobId } = await params;

  const [project, canSeeUsers, canSeeFinance, canSeeDisputes] = await Promise.all([
    loadProjectDetail(supabase, jobId),
    adminCan("manage_users"),
    adminCan("view_finance"),
    adminCan("view_disputes"),
  ]);

  if (!project) notFound();

  const person = (id: string | null, name: string | null) =>
    id && name ? (
      canSeeUsers ? (
        <Link href={ADMIN_ROUTES.user(id)} className="text-accent hover:underline">
          {name}
        </Link>
      ) : (
        name
      )
    ) : (
      <span className="text-muted">—</span>
    );

  return (
    <div className="space-y-8">
      <Link href={ADMIN_ROUTES.projects} className="text-muted hover:text-foreground text-sm">
        ← All projects
      </Link>

      <PageHeader
        title={project.title}
        description={`${jobReference(project.id)} · ${project.categoryName ?? "Other"}`}
        action={<Badge tone={toneForStatus(project.status)}>{JOB_STATUS_LABELS[project.status]}</Badge>}
      />

      <section className="border-border grid gap-6 rounded-xl border bg-surface p-5 md:grid-cols-[1fr_280px]">
        <div className="space-y-2">
          <h2>Brief</h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {project.description ?? <span className="text-muted">No description.</span>}
          </p>
        </div>
        <dl className="grid content-start gap-4">
          <Fact label="Budget">{project.budgetPaise !== null ? formatPaiseCompact(project.budgetPaise) : "—"}</Fact>
          <Fact label="Client">{person(project.clientId, project.clientName)}</Fact>
          <Fact label="Freelancer">{person(project.freelancerId, project.freelancerName)}</Fact>
          <Fact label="Opt-ins">{project.optInCount}</Fact>
          <Fact label="Revisions used">{project.revisionCount}</Fact>
        </dl>
      </section>

      <section className="space-y-3">
        <h2>Dates</h2>
        <dl className="border-border grid gap-4 rounded-xl border bg-surface p-5 sm:grid-cols-3 lg:grid-cols-4">
          <Fact label="Created">{formatDate(project.createdAt)}</Fact>
          <Fact label="Published">{project.publishedAt ? formatDate(project.publishedAt) : "—"}</Fact>
          <Fact label="Deadline">{project.deadlineAt ? formatDate(project.deadlineAt) : "—"}</Fact>
          <Fact label="Assigned">{project.assignedAt ? formatDate(project.assignedAt) : "—"}</Fact>
          <Fact label="Delivered">{project.deliveredAt ? formatDate(project.deliveredAt) : "—"}</Fact>
          <Fact label="Completed">{project.completedAt ? formatDate(project.completedAt) : "—"}</Fact>
          <Fact label="Cancelled">{project.cancelledAt ? formatDate(project.cancelledAt) : "—"}</Fact>
        </dl>
      </section>

      {canSeeDisputes && project.disputeIds.length > 0 ? (
        <section className="space-y-3">
          <h2>Disputes</h2>
          <ul className="flex flex-wrap gap-2">
            {project.disputeIds.map((id) => (
              <li key={id}>
                <Link href={ADMIN_ROUTES.dispute(id)} className="text-accent text-sm hover:underline">
                  Open case {id.slice(0, 8)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2>Money</h2>
        {!canSeeFinance ? (
          <p className="text-muted text-sm">Payments are visible to accounts with finance access.</p>
        ) : project.money.length === 0 ? (
          <p className="text-muted text-sm">No payments or refunds on this project.</p>
        ) : (
          <div className="border-border overflow-x-auto rounded-xl border bg-surface">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th>Reference</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {project.money.map((row) => (
                  <tr key={`${row.kind}-${row.id}`}>
                    <td className="capitalize">{row.kind}</td>
                    <td>
                      <Badge tone={toneForStatus(row.status)}>{row.status.replaceAll("_", " ")}</Badge>
                    </td>
                    <td className="tabular-nums">{formatPaise(row.amountPaise)}</td>
                    <td className="text-muted font-mono text-xs">{row.reference ?? "—"}</td>
                    <td className="text-muted whitespace-nowrap">{formatDate(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2>Activity</h2>
        {project.events.length === 0 ? (
          <p className="text-muted text-sm">No events recorded.</p>
        ) : (
          <ol className="border-border divide-border divide-y rounded-xl border bg-surface">
            {project.events.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{event.type.replace(/^job\./, "").replaceAll("_", " ")}</p>
                  <p className="text-muted text-xs">
                    {event.actorName ?? event.actorRole}
                    {event.fromStatus && event.toStatus
                      ? ` · ${JOB_STATUS_LABELS[event.fromStatus]} → ${JOB_STATUS_LABELS[event.toStatus]}`
                      : ""}
                  </p>
                </div>
                <span className="text-muted text-xs whitespace-nowrap">{formatWhen(event.createdAt)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
