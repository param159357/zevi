import type { Metadata } from "next";
import Link from "next/link";

import { Badge, PageHeader } from "@/components/admin/ConsoleBits";
import { ModerationForm } from "@/components/admin/ModerationForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { MODERATION_TRIGGER_LABELS, loadModerationQueue } from "@/lib/admin/console";
import { requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatWhen } from "@/lib/utils/format";
import { formatPaiseCompact } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Moderation · Zevi console" };

/**
 * Jobs held before freelancers can see them: "Other" category posts (spec §5)
 * and a client's first job above ₹2,000 (spec §10, against chargebacks).
 * Oldest first, because every hour here is a client waiting.
 */
export default async function ModerationPage() {
  await requireAdmin("manage_users");
  const supabase = await createClient();
  const { items, categories } = await loadModerationQueue(supabase);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderation"
        description={
          items.length === 0
            ? "Nothing is waiting."
            : `${items.length} ${items.length === 1 ? "job" : "jobs"} waiting, oldest first. Freelancers can't see these until you approve them.`
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon="check-circle"
          title="The queue is clear"
          description="Held jobs appear here: posts in “Other” and a client's first job above ₹2,000."
        />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="border-border grid gap-5 rounded-xl border bg-surface p-5 lg:grid-cols-[1fr_340px]">
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="warn">{MODERATION_TRIGGER_LABELS[item.trigger]}</Badge>
                  <span className="text-muted text-xs">Waiting since {formatWhen(item.createdAt)}</span>
                </div>
                <h2 className="text-base">
                  <Link href={ADMIN_ROUTES.project(item.job.id)} className="hover:underline">
                    {item.job.title}
                  </Link>
                </h2>
                <p className="text-muted text-sm">
                  {[
                    item.job.clientName,
                    item.job.budgetPaise !== null ? formatPaiseCompact(item.job.budgetPaise) : null,
                    item.job.categoryName ?? "Posted as Other",
                    item.job.deadlineAt ? `due ${formatDate(item.job.deadlineAt)}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="line-clamp-6 text-sm leading-relaxed whitespace-pre-wrap">
                  {item.job.description ?? "No description."}
                </p>
              </div>

              <ModerationForm
                moderationId={item.id}
                needsCategory={item.job.postedAsOther}
                currentCategoryId={item.job.categoryId}
                categories={categories}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
