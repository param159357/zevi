import type { Metadata } from "next";

import { ActionForm } from "@/components/admin/ActionForm";
import { Badge, PageHeader } from "@/components/admin/ConsoleBits";
import { EmptyState } from "@/components/ui/EmptyState";
import { loadSuppressions } from "@/lib/admin/console-two";
import { releaseSuppressionAction } from "@/lib/admin/console-two-actions";
import { requireAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Email health · Zevi console" };

const REASON_LABELS: Record<string, string> = {
  hard_bounce: "Address doesn't exist",
  complaint: "Marked as spam",
  repeated_soft_bounce: "Mailbox full, repeatedly",
  manual: "Added by an admin",
};

/**
 * Addresses Zevi has stopped emailing because the mail bounced or the person
 * complained (0039). Releasing one means "send here again" — do it only when
 * the person has fixed their mailbox or asked for email back. The bounce
 * history itself is kept either way.
 */
export default async function EmailHealthPage() {
  await requireAdmin("manage_users");
  const supabase = await createClient();
  const suppressions = await loadSuppressions(supabase);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email health"
        description={`${suppressions.length} ${suppressions.length === 1 ? "address is" : "addresses are"} not being emailed.`}
      />

      {suppressions.length === 0 ? (
        <EmptyState icon="check-circle" title="Every address is receiving email" description="Bounced and complaining addresses appear here." />
      ) : (
        <ul className="space-y-3">
          {suppressions.map((item) => (
            <li key={item.id} className="border-border grid gap-4 rounded-xl border bg-surface p-5 md:grid-cols-[1fr_320px]">
              <div className="min-w-0 space-y-1">
                <p className="font-medium break-all">{item.email}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.reason === "complaint" ? "bad" : "warn"}>
                    {REASON_LABELS[item.reason] ?? item.reason.replaceAll("_", " ")}
                  </Badge>
                  <span className="text-muted text-xs">
                    Since {formatWhen(item.suppressedAt)} · {item.eventCount} event{item.eventCount === 1 ? "" : "s"}
                  </span>
                </div>
                {item.detail ? <p className="text-muted text-sm">{item.detail}</p> : null}
              </div>
              <ActionForm
                action={releaseSuppressionAction}
                submitLabel="Start emailing again"
                noteName="reason"
                noteLabel="Reason"
                notePlaceholder="e.g. User confirmed the mailbox is fixed"
                variant="secondary"
              >
                <input type="hidden" name="email" value={item.email} />
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
