import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader, Pager } from "@/components/admin/ConsoleBits";
import { EmptyState } from "@/components/ui/EmptyState";
import { loadAuditLog } from "@/lib/admin/console";
import { requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Audit log · Zevi console" };

const TARGETS = [
  { value: "", label: "Everything" },
  { value: "jobs", label: "Projects" },
  { value: "disputes", label: "Disputes" },
  { value: "worker_applications", label: "Freelancer approvals" },
  { value: "worker_kyc", label: "KYC" },
  { value: "profiles", label: "Users" },
  { value: "payout_batches", label: "Payout batches" },
  { value: "payouts", label: "Payouts" },
  { value: "email_suppressions", label: "Email suppressions" },
];

/**
 * Every console decision, newest first. The table is append-only by trigger —
 * nothing here can be edited or deleted, by anyone — which is what makes it
 * worth reading.
 */
export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string; page?: string }>;
}) {
  await requireAdmin("view_audit_log");
  const supabase = await createClient();

  const params = await searchParams;
  const target = TARGETS.some((option) => option.value === params.target) ? (params.target ?? "") : "";
  const log = await loadAuditLog(supabase, { target: target || null, page: Number(params.page ?? "1") });

  const hrefFor = (page: number) => {
    const query = new URLSearchParams();
    if (target) query.set("target", target);
    if (page > 1) query.set("page", String(page));
    const text = query.toString();
    return text ? `${ADMIN_ROUTES.audit}?${text}` : ADMIN_ROUTES.audit;
  };

  const linkFor = (table: string, id: string | null) => {
    if (!id) return null;
    if (table === "jobs") return ADMIN_ROUTES.project(id);
    if (table === "disputes") return ADMIN_ROUTES.dispute(id);
    if (table === "profiles") return ADMIN_ROUTES.user(id);
    if (table === "worker_applications") return ADMIN_ROUTES.application(id);
    if (table === "payout_batches") return ADMIN_ROUTES.payoutBatch(id);
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" description="Every console action, with who did it and why. Permanent." />

      <form method="get" className="flex flex-wrap gap-2">
        <select
          name="target"
          defaultValue={target}
          aria-label="Filter by area"
          className="bg-surface border-border-strong rounded-lg border px-3 py-2 text-sm"
        >
          {TARGETS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button type="submit" className="action-link">
          Filter
        </button>
      </form>

      {log.rows.length === 0 ? (
        <EmptyState icon="file" title="No entries" description="Console decisions will appear here as they happen." />
      ) : (
        <div className="border-border overflow-x-auto rounded-xl border bg-surface">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Action</th>
                <th>Reason</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {log.rows.map((row) => {
                const href = linkFor(row.targetTable, row.targetId);
                return (
                  <tr key={row.id}>
                    <td className="text-muted whitespace-nowrap">{formatWhen(row.createdAt)}</td>
                    <td className="whitespace-nowrap">{row.adminName}</td>
                    <td className="font-mono text-xs">{row.action}</td>
                    <td className="max-w-[360px] text-sm">{row.reason}</td>
                    <td className="whitespace-nowrap">
                      {href ? (
                        <Link href={href} className="text-accent hover:underline">
                          Open
                        </Link>
                      ) : (
                        <span className="text-muted text-xs">{row.targetTable}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pager page={log.page} hasMore={log.hasMore} hrefFor={hrefFor} />
    </div>
  );
}
