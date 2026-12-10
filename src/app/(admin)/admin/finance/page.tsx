import type { Metadata } from "next";
import Link from "next/link";

import { Badge, PageHeader, toneForStatus } from "@/components/admin/ConsoleBits";
import { loadFinanceOverview, type MoneyRow } from "@/lib/admin/console";
import { requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/format";
import { formatPaise } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Transactions · Zevi console" };

/**
 * Where the money is. The balances come straight from the append-only ledger
 * (`ledger_account_balances`), so they are what the books say rather than a
 * second calculation that could drift. GST is shown apart from revenue: it is
 * owed to the government, never earned.
 */
export default async function FinancePage() {
  await requireAdmin("view_finance");
  const supabase = await createClient();
  const overview = await loadFinanceOverview(supabase);
  const { balances } = overview;

  const cards = [
    { label: "Held in escrow", value: balances.escrowPaise, note: "Client money for jobs in progress" },
    { label: "Owed to freelancers", value: balances.freelancersOwedPaise, note: "Approved, not yet paid out" },
    { label: "Platform revenue", value: balances.revenuePaise, note: "Commission and fees earned" },
    { label: "GST payable", value: balances.taxPayablePaise, note: "Collected, owed to the government" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Transactions" description="Balances from the ledger, and the latest money movements." />

      <dl className="workspace-stats">
        {cards.map((card) => (
          <div key={card.label} className="workspace-stat">
            <dt>{card.label}</dt>
            <dd>{formatPaise(card.value)}</dd>
            <p className="text-muted mt-1 text-xs">{card.note}</p>
          </div>
        ))}
      </dl>
      <p className="text-muted -mt-4 text-xs">Gateway fees paid to date: {formatPaise(balances.gatewayFeesPaise)}</p>

      <MoneyTable title="Payments from clients" rows={overview.payments} referenceLabel="Razorpay ID" />
      <MoneyTable title="Refunds to clients" rows={overview.refunds} referenceLabel="Refund ID" />
      <MoneyTable title="Payouts to freelancers" rows={overview.payouts} referenceLabel="UTR" />
    </div>
  );
}

function MoneyTable({ title, rows, referenceLabel }: { title: string; rows: MoneyRow[]; referenceLabel: string }) {
  return (
    <section className="space-y-3">
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted text-sm">None yet.</p>
      ) : (
        <div className="border-border overflow-x-auto rounded-xl border bg-surface">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
                <th>Amount</th>
                <th>{referenceLabel}</th>
                <th>Project</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="text-muted whitespace-nowrap">{formatDate(row.createdAt)}</td>
                  <td>
                    <Badge tone={toneForStatus(row.status)}>{row.status.replaceAll("_", " ")}</Badge>
                  </td>
                  <td className="tabular-nums">{formatPaise(row.amountPaise)}</td>
                  <td className="text-muted font-mono text-xs">{row.reference ?? "—"}</td>
                  <td>
                    {row.jobId ? (
                      <Link href={ADMIN_ROUTES.project(row.jobId)} className="text-accent hover:underline">
                        View
                      </Link>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="text-muted max-w-[260px] truncate text-xs">{row.detail?.replaceAll("_", " ") ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
