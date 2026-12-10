import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/admin/ActionForm";
import { Badge, PageHeader, toneForStatus } from "@/components/admin/ConsoleBits";
import { EmptyState } from "@/components/ui/EmptyState";
import { loadRefundQueue } from "@/lib/admin/console-two";
import { retryRefund } from "@/lib/admin/console-two-actions";
import { requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/utils/format";
import { formatPaise } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Refunds · Zevi console" };

/**
 * Refunds that have not finished: failed ones first, then those still with
 * the gateway. A client was told this money is coming, so a failed row here
 * is a promise not yet kept.
 */
export default async function RefundsPage() {
  await requireAdmin("manage_payouts");
  const supabase = await createClient();
  const items = await loadRefundQueue(supabase);

  const failed = items.filter((item) => item.status === "failed");
  const inFlight = items.filter((item) => item.status !== "failed");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Refunds"
        description={`${failed.length} failed · ${inFlight.length} in progress. Completed refunds are in Transactions.`}
      />

      <section className="space-y-3">
        <h2>Failed</h2>
        {failed.length === 0 ? (
          <EmptyState icon="check-circle" title="No failed refunds" description="Every refund has gone through or is still in progress." />
        ) : (
          <ul className="space-y-3">
            {failed.map((item) => (
              <li key={item.id} className="border-border grid gap-4 rounded-xl border bg-surface p-5 md:grid-cols-[1fr_320px]">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="bad">Failed</Badge>
                    <span className="font-semibold tabular-nums">{formatPaise(item.amountPaise)}</span>
                    <span className="text-muted text-xs">{item.reason.replaceAll("_", " ")}</span>
                  </div>
                  <Link href={ADMIN_ROUTES.project(item.jobId)} className="text-sm font-medium hover:underline">
                    {item.jobTitle}
                  </Link>
                  <p className="text-muted text-xs">
                    Raised {formatWhen(item.createdAt)} · {item.attempts} attempt{item.attempts === 1 ? "" : "s"}
                    {item.razorpayRefundId ? ` · Razorpay ${item.razorpayRefundId}` : ""}
                  </p>
                  {item.failureReason ? <p className="text-danger text-sm">{item.failureReason}</p> : null}
                </div>
                {item.canRetry ? (
                  <ActionForm action={retryRefund} submitLabel="Retry refund" notePlaceholder="e.g. Razorpay outage is over">
                    <input type="hidden" name="refundId" value={item.id} />
                  </ActionForm>
                ) : (
                  <p className="text-muted text-sm">
                    Razorpay accepted this refund and the bank rejected it, usually because the card is closed.
                    Contact the client for another way to pay them back.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2>In progress</h2>
        {inFlight.length === 0 ? (
          <p className="text-muted text-sm">Nothing is waiting on the gateway.</p>
        ) : (
          <div className="border-border overflow-x-auto rounded-xl border bg-surface">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th>Attempts</th>
                  <th>Raised</th>
                </tr>
              </thead>
              <tbody>
                {inFlight.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link href={ADMIN_ROUTES.project(item.jobId)} className="hover:underline">
                        {item.jobTitle}
                      </Link>
                    </td>
                    <td>
                      <Badge tone={toneForStatus(item.status)}>{item.status}</Badge>
                    </td>
                    <td className="tabular-nums">{formatPaise(item.amountPaise)}</td>
                    <td>{item.attempts}</td>
                    <td className="text-muted whitespace-nowrap">{formatWhen(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
