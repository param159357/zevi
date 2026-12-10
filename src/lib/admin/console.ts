/**
 * Reads for the console modules added on 2026-12-10: Projects, Moderation,
 * Transactions and the Audit log.
 *
 * Every query runs under the signed-in admin's own client, so the existing
 * policies decide what comes back: `jobs` and its children on is_admin(),
 * `job_moderation` on manage_users, money tables on view_finance, the audit
 * log on view_audit_log. A role without the permission gets empty rows, and
 * the page guard 404s it before that anyway.
 *
 * Names come from `public_profiles` (first name, readable by anyone signed
 * in) rather than `profiles`, so a console role without manage_users can
 * still tell who is who without reading PII.
 */

import type { Database } from "@/types/database.types";
import { JOB_STATUS_LABELS } from "@/lib/admin/labels";
import { createClient } from "@/lib/supabase/server";

export { JOB_STATUS_LABELS, MODERATION_REASON_LABELS, MODERATION_TRIGGER_LABELS } from "@/lib/admin/labels";
export type { CategoryOption } from "@/lib/admin/labels";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;
type JobStatus = Database["public"]["Enums"]["job_status"];
type ModerationTrigger = Database["public"]["Enums"]["moderation_trigger"];

export const PROJECT_PAGE_SIZE = 25;
export const AUDIT_PAGE_SIZE = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanTerm(term: string): string {
  return term.replace(/[%,()\\]/g, " ").trim();
}

async function loadNames(
  supabase: ServerSupabaseClient,
  ids: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
  if (unique.length === 0) return new Map();

  const { data, error } = await supabase
    .from("public_profiles")
    .select("profile_id, display_name")
    .in("profile_id", unique);

  if (error) throw new Error(`Could not load names: ${error.message}`);
  return new Map((data ?? []).map((row) => [row.profile_id, row.display_name]));
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export type ProjectRow = {
  id: string;
  title: string;
  status: JobStatus;
  budgetPaise: number | null;
  categoryName: string | null;
  clientName: string;
  freelancerName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProjectSearch = {
  rows: ProjectRow[];
  total: number;
  page: number;
  pageCount: number;
};

export function parseJobStatus(value: string | undefined): JobStatus | null {
  return value && value in JOB_STATUS_LABELS ? (value as JobStatus) : null;
}

export async function searchProjects(
  supabase: ServerSupabaseClient,
  options: { term: string; status: JobStatus | null; page: number },
): Promise<ProjectSearch> {
  const page = Math.max(1, Math.floor(options.page) || 1);
  const from = (page - 1) * PROJECT_PAGE_SIZE;

  let query = supabase
    .from("jobs")
    .select(
      "id, title, status, budget_paise, client_id, assigned_worker_id, created_at, updated_at, categories(name)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(from, from + PROJECT_PAGE_SIZE - 1);

  if (options.status) {
    query = query.eq("status", options.status);
  } else {
    query = query.neq("status", "draft");
  }

  const term = cleanTerm(options.term);
  if (UUID_PATTERN.test(term)) {
    query = query.eq("id", term);
  } else if (term.length >= 2) {
    query = query.ilike("title", `%${term}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Could not search projects: ${error.message}`);

  const rows = data ?? [];
  const names = await loadNames(
    supabase,
    rows.flatMap((row) => [row.client_id, row.assigned_worker_id]),
  );
  const total = count ?? rows.length;

  return {
    rows: rows.map((row) => ({
      id: row.id,
      title: row.title ?? "Untitled draft",
      status: row.status,
      budgetPaise: row.budget_paise,
      categoryName: row.categories?.name ?? null,
      clientName: names.get(row.client_id) ?? "Unknown client",
      freelancerName: row.assigned_worker_id ? (names.get(row.assigned_worker_id) ?? "Unknown") : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PROJECT_PAGE_SIZE)),
  };
}

export type ProjectEvent = {
  id: number;
  type: string;
  actorRole: string;
  actorName: string | null;
  fromStatus: JobStatus | null;
  toStatus: JobStatus | null;
  createdAt: string;
};

export type ProjectMoney = {
  kind: "payment" | "refund";
  id: string;
  status: string;
  amountPaise: number;
  provider: string | null;
  reference: string | null;
  createdAt: string;
};

export type ProjectDetail = {
  id: string;
  title: string;
  description: string | null;
  status: JobStatus;
  budgetPaise: number | null;
  categoryName: string | null;
  postedAsOther: boolean;
  clientId: string;
  clientName: string;
  freelancerId: string | null;
  freelancerName: string | null;
  optInCount: number;
  revisionCount: number;
  createdAt: string;
  publishedAt: string | null;
  deadlineAt: string | null;
  assignedAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  events: ProjectEvent[];
  money: ProjectMoney[];
  disputeIds: string[];
};

export async function loadProjectDetail(
  supabase: ServerSupabaseClient,
  jobId: string,
): Promise<ProjectDetail | null> {
  if (!UUID_PATTERN.test(jobId)) return null;

  const { data: job, error } = await supabase
    .from("jobs")
    .select("*, categories(name)")
    .eq("id", jobId)
    .maybeSingle();

  if (error) throw new Error(`Could not load project ${jobId}: ${error.message}`);
  if (!job) return null;

  const [events, payments, refunds, disputes] = await Promise.all([
    supabase
      .from("job_events")
      .select("id, event_type, actor_id, actor_role, from_status, to_status, created_at")
      .eq("job_id", jobId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("payments")
      .select("id, status, amount_paise, provider, razorpay_payment_id, created_at")
      .eq("job_id", jobId)
      .order("created_at", { ascending: false }),
    supabase
      .from("refunds")
      .select("id, status, amount_paise, razorpay_refund_id, created_at")
      .eq("job_id", jobId)
      .order("created_at", { ascending: false }),
    supabase.from("disputes").select("id").eq("job_id", jobId),
  ]);

  for (const result of [events, payments, refunds, disputes]) {
    if (result.error) throw new Error(`Could not load project ${jobId}: ${result.error.message}`);
  }

  const names = await loadNames(supabase, [
    job.client_id,
    job.assigned_worker_id,
    ...(events.data ?? []).map((event) => event.actor_id),
  ]);

  return {
    id: job.id,
    title: job.title ?? "Untitled draft",
    description: job.description,
    status: job.status,
    budgetPaise: job.budget_paise,
    categoryName: job.categories?.name ?? null,
    postedAsOther: job.posted_as_other,
    clientId: job.client_id,
    clientName: names.get(job.client_id) ?? "Unknown client",
    freelancerId: job.assigned_worker_id,
    freelancerName: job.assigned_worker_id ? (names.get(job.assigned_worker_id) ?? "Unknown") : null,
    optInCount: job.opt_in_count,
    revisionCount: job.revision_count,
    createdAt: job.created_at,
    publishedAt: job.published_at,
    deadlineAt: job.deadline_at,
    assignedAt: job.assigned_at,
    deliveredAt: job.delivered_at,
    completedAt: job.completed_at,
    cancelledAt: job.cancelled_at,
    events: (events.data ?? []).map((event) => ({
      id: event.id,
      type: event.event_type,
      actorRole: event.actor_role,
      actorName: event.actor_id ? (names.get(event.actor_id) ?? null) : null,
      fromStatus: event.from_status,
      toStatus: event.to_status,
      createdAt: event.created_at,
    })),
    money: [
      ...(payments.data ?? []).map(
        (payment): ProjectMoney => ({
          kind: "payment",
          id: payment.id,
          status: payment.status,
          amountPaise: payment.amount_paise,
          provider: payment.provider,
          reference: payment.razorpay_payment_id,
          createdAt: payment.created_at,
        }),
      ),
      ...(refunds.data ?? []).map(
        (refund): ProjectMoney => ({
          kind: "refund",
          id: refund.id,
          status: refund.status,
          amountPaise: refund.amount_paise,
          provider: "razorpay",
          reference: refund.razorpay_refund_id,
          createdAt: refund.created_at,
        }),
      ),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    disputeIds: (disputes.data ?? []).map((dispute) => dispute.id),
  };
}

// ---------------------------------------------------------------------------
// Moderation
// ---------------------------------------------------------------------------

export type ModerationItem = {
  id: string;
  trigger: ModerationTrigger;
  status: string;
  createdAt: string;
  job: {
    id: string;
    title: string;
    description: string | null;
    budgetPaise: number | null;
    deadlineAt: string | null;
    postedAsOther: boolean;
    categoryId: string | null;
    categoryName: string | null;
    clientName: string;
  };
};

import type { CategoryOption } from "@/lib/admin/labels";

export async function loadModerationQueue(
  supabase: ServerSupabaseClient,
): Promise<{ items: ModerationItem[]; categories: CategoryOption[] }> {
  const [queue, categories] = await Promise.all([
    supabase
      .from("job_moderation")
      .select(
        "id, trigger, status, created_at, jobs(id, title, description, budget_paise, deadline_at, posted_as_other, category_id, client_id, status, categories(name))",
      )
      .in("status", ["pending", "escalated"])
      .order("created_at", { ascending: true })
      .limit(100),
    supabase.from("categories").select("id, name").eq("status", "active").order("position"),
  ]);

  if (queue.error) throw new Error(`Could not load the moderation queue: ${queue.error.message}`);
  if (categories.error) throw new Error(`Could not load categories: ${categories.error.message}`);

  const rows = (queue.data ?? []).filter((row) => row.jobs !== null);
  const names = await loadNames(
    supabase,
    rows.map((row) => row.jobs?.client_id),
  );

  return {
    items: rows.flatMap((row) => {
      const job = row.jobs;
      if (!job) return [];
      return [
        {
          id: row.id,
          trigger: row.trigger,
          status: row.status,
          createdAt: row.created_at,
          job: {
            id: job.id,
            title: job.title ?? "Untitled",
            description: job.description,
            budgetPaise: job.budget_paise,
            deadlineAt: job.deadline_at,
            postedAsOther: job.posted_as_other,
            categoryId: job.category_id,
            categoryName: job.categories?.name ?? null,
            clientName: names.get(job.client_id) ?? "Unknown client",
          },
        },
      ];
    }),
    categories: (categories.data ?? []).map((category) => ({ id: category.id, name: category.name })),
  };
}

// ---------------------------------------------------------------------------
// Transactions and balances
// ---------------------------------------------------------------------------

export type BalanceSummary = {
  /** Client money held for jobs in progress. A liability: what we must hand on. */
  escrowPaise: number;
  /** Earnings approved but not yet paid out to freelancers. */
  freelancersOwedPaise: number;
  /** Commission and fees earned. */
  revenuePaise: number;
  /** GST collected and owed to the government. Never revenue. */
  taxPayablePaise: number;
  /** Gateway fees paid. */
  gatewayFeesPaise: number;
};

export type MoneyRow = {
  id: string;
  jobId: string | null;
  status: string;
  amountPaise: number;
  reference: string | null;
  detail: string | null;
  createdAt: string;
};

export type FinanceOverview = {
  balances: BalanceSummary;
  payments: MoneyRow[];
  refunds: MoneyRow[];
  payouts: MoneyRow[];
};

export async function loadFinanceOverview(supabase: ServerSupabaseClient): Promise<FinanceOverview> {
  const [balances, payments, refunds, payouts] = await Promise.all([
    supabase.from("ledger_account_balances").select("type, balance_paise"),
    supabase
      .from("payments")
      .select("id, job_id, status, amount_paise, razorpay_payment_id, failure_reason, created_at")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("refunds")
      .select("id, job_id, status, amount_paise, razorpay_refund_id, failure_reason, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("payouts")
      .select("id, status, amount_paise, utr, failure_reason, created_at")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  for (const result of [balances, payments, refunds, payouts]) {
    if (result.error) throw new Error(`Could not load transactions: ${result.error.message}`);
  }

  // The view is debit-positive. Liabilities and revenue carry credit
  // balances, so they read negative there and are flipped for display.
  const sum = (type: string) =>
    (balances.data ?? [])
      .filter((row) => row.type === type)
      .reduce((total, row) => total + Number(row.balance_paise ?? 0), 0);

  return {
    balances: {
      escrowPaise: -sum("escrow"),
      freelancersOwedPaise: -sum("worker_payable"),
      revenuePaise: -sum("platform_revenue"),
      taxPayablePaise: -sum("tax_payable"),
      gatewayFeesPaise: sum("gateway_fees"),
    },
    payments: (payments.data ?? []).map((row) => ({
      id: row.id,
      jobId: row.job_id,
      status: row.status,
      amountPaise: row.amount_paise,
      reference: row.razorpay_payment_id,
      detail: row.failure_reason,
      createdAt: row.created_at,
    })),
    refunds: (refunds.data ?? []).map((row) => ({
      id: row.id,
      jobId: row.job_id,
      status: row.status,
      amountPaise: row.amount_paise,
      reference: row.razorpay_refund_id,
      detail: row.failure_reason ?? row.reason,
      createdAt: row.created_at,
    })),
    payouts: (payouts.data ?? []).map((row) => ({
      id: row.id,
      jobId: null,
      status: row.status,
      amountPaise: row.amount_paise,
      reference: row.utr,
      detail: row.failure_reason,
      createdAt: row.created_at,
    })),
  };
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export type AuditRow = {
  id: number;
  adminName: string;
  action: string;
  targetTable: string;
  targetId: string | null;
  reason: string;
  createdAt: string;
};

export type AuditPage = { rows: AuditRow[]; page: number; hasMore: boolean };

export async function loadAuditLog(
  supabase: ServerSupabaseClient,
  options: { target: string | null; page: number },
): Promise<AuditPage> {
  const page = Math.max(1, Math.floor(options.page) || 1);
  const from = (page - 1) * AUDIT_PAGE_SIZE;

  let query = supabase
    .from("admin_audit_log")
    .select("id, admin_id, action, target_table, target_id, reason, created_at")
    .order("created_at", { ascending: false })
    // One extra row tells us whether there is a next page without a count.
    .range(from, from + AUDIT_PAGE_SIZE);

  if (options.target && /^[a-z_]{2,40}$/.test(options.target)) {
    query = query.eq("target_table", options.target);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Could not load the audit log: ${error.message}`);

  const rows = data ?? [];
  const names = await loadNames(
    supabase,
    rows.map((row) => row.admin_id),
  );

  return {
    rows: rows.slice(0, AUDIT_PAGE_SIZE).map((row) => ({
      id: row.id,
      adminName: names.get(row.admin_id) ?? "Unknown admin",
      action: row.action,
      targetTable: row.target_table,
      targetId: row.target_id,
      reason: row.reason,
      createdAt: row.created_at,
    })),
    page,
    hasMore: rows.length > AUDIT_PAGE_SIZE,
  };
}
