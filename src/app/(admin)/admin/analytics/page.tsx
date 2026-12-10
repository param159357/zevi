import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/admin/ConsoleBits";
import { loadMetrics } from "@/lib/admin/console-two";
import { requireAnyAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Analytics · Zevi console" };

const RANGES = [7, 30, 90, 365];

function percent(part: number, whole: number): string {
  if (whole === 0) return "—";
  return `${Math.round((part / whole) * 100)}%`;
}

/**
 * Spec §7: six numbers only. "Repeat rate on both sides is the number that
 * tells you whether Zevi works", so those two are first and largest. Money
 * figures only show for accounts with finance access.
 */
export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAnyAdmin();
  const supabase = await createClient();
  const { days: rawDays } = await searchParams;
  const days = RANGES.includes(Number(rawDays)) ? Number(rawDays) : 30;
  const metrics = await loadMetrics(supabase, days);

  if (!metrics) {
    return <PageHeader title="Analytics" description="These numbers are not available to this account." />;
  }

  const headline = [
    {
      label: "Freelancers who came back",
      value: percent(metrics.freelancersWithRepeat, metrics.freelancersWithAJob),
      note: `${metrics.freelancersWithRepeat} of ${metrics.freelancersWithAJob} with a completed job did a second one (all time)`,
    },
    {
      label: "Clients who came back",
      value: percent(metrics.clientsWithRepeat, metrics.clientsWithAJob),
      note: `${metrics.clientsWithRepeat} of ${metrics.clientsWithAJob} who posted have posted again (all time)`,
    },
  ];

  const cards = [
    {
      label: "Jobs posted vs completed",
      value: `${metrics.jobsPosted} / ${metrics.jobsCompleted}`,
      note: `Last ${metrics.days} days`,
    },
    {
      label: "Median time to hire",
      value: metrics.medianHoursToAssign !== null ? `${metrics.medianHoursToAssign} h` : "—",
      note: "From posting to a freelancer being picked",
    },
    {
      label: "Dispute rate",
      value: percent(metrics.disputesOpened, metrics.jobsAssigned),
      note: `${metrics.disputesOpened} disputes on ${metrics.jobsAssigned} hires`,
    },
    {
      label: "GMV and commission",
      value: metrics.gmvPaise !== null ? formatPaise(metrics.gmvPaise) : "Finance only",
      note:
        metrics.commissionPaise !== null
          ? `${formatPaise(metrics.commissionPaise)} commission on completed jobs`
          : "Needs finance access",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="The six numbers from the spec. Repeat rates matter most."
        action={
          <nav className="project-filters" aria-label="Time range">
            {RANGES.map((range) => (
              <Link
                key={range}
                href={`${ADMIN_ROUTES.analytics}?days=${range}`}
                aria-current={range === days ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm ${range === days ? "bg-surface font-medium shadow-sm" : "text-muted"}`}
              >
                {range === 365 ? "1 year" : `${range} days`}
              </Link>
            ))}
          </nav>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {headline.map((item) => (
          <div key={item.label} className="border-border rounded-xl border bg-surface p-6">
            <p className="text-muted text-sm">{item.label}</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{item.value}</p>
            <p className="text-muted mt-2 text-xs">{item.note}</p>
          </div>
        ))}
      </div>

      <dl className="workspace-stats">
        {cards.map((card) => (
          <div key={card.label} className="workspace-stat">
            <dt>{card.label}</dt>
            <dd>{card.value}</dd>
            <p className="text-muted mt-1 text-xs">{card.note}</p>
          </div>
        ))}
      </dl>
    </div>
  );
}
