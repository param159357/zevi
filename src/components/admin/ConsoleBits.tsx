import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** Small presentational pieces shared by the console's list and detail pages. */

const TONES = {
  neutral: "border-border bg-surface-muted text-muted",
  good: "border-success/30 bg-success/10 text-success",
  warn: "border-warning/30 bg-warning/10 text-warning",
  bad: "border-danger/30 bg-danger/10 text-danger",
  info: "border-accent/30 bg-accent-soft text-accent",
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Colour for any status string the console shows: jobs, payments, refunds, payouts. */
export function toneForStatus(status: string): BadgeTone {
  if (["completed", "captured", "paid", "approved", "processed", "succeeded"].includes(status)) return "good";
  if (["disputed", "failed", "rejected", "cancelled", "reversed"].includes(status)) return "bad";
  if (["pending_moderation", "pending", "submitted", "processing", "revision_requested", "queued", "escalated"].includes(status))
    return "warn";
  if (["open", "assigned", "delivered", "created", "authorized", "in_payout"].includes(status)) return "info";
  return "neutral";
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="workspace-banner">
      <div className="space-y-1">
        <h1>{title}</h1>
        {description ? <p className="text-muted text-sm">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Pager({
  page,
  pageCount,
  hasMore,
  hrefFor,
}: {
  page: number;
  pageCount?: number;
  hasMore?: boolean;
  hrefFor: (page: number) => string;
}) {
  const hasNext = pageCount !== undefined ? page < pageCount : Boolean(hasMore);
  if (page <= 1 && !hasNext) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className="text-accent hover:underline">
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">
        Page {page}
        {pageCount !== undefined ? ` of ${pageCount}` : ""}
      </span>
      {hasNext ? (
        <Link href={hrefFor(page + 1)} className="text-accent hover:underline">
          Older →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}
