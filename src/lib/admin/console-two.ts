/**
 * Reads for console stage 2: Refunds, Reports, Categories, Settings, Team,
 * Analytics and Email health. Same rule as console.ts — the admin's own
 * client, so policies (or the gated definer functions in 20261210100000)
 * decide what comes back.
 */

import type { Database, Json } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;
type CategoryStatus = Database["public"]["Enums"]["category_status"];

async function loadNames(supabase: ServerSupabaseClient, ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
  if (unique.length === 0) return new Map<string, string>();
  const { data, error } = await supabase
    .from("public_profiles")
    .select("profile_id, display_name")
    .in("profile_id", unique);
  if (error) throw new Error(`Could not load names: ${error.message}`);
  return new Map((data ?? []).map((row) => [row.profile_id, row.display_name]));
}

// ---------------------------------------------------------------------------
// Refunds
// ---------------------------------------------------------------------------

export type RefundItem = {
  id: string;
  jobId: string;
  jobTitle: string;
  status: string;
  reason: string;
  amountPaise: number;
  attempts: number;
  razorpayRefundId: string | null;
  failureReason: string | null;
  createdAt: string;
  canRetry: boolean;
};

export async function loadRefundQueue(supabase: ServerSupabaseClient): Promise<RefundItem[]> {
  const { data, error } = await supabase
    .from("refunds")
    .select("id, job_id, status, reason, amount_paise, attempts, razorpay_refund_id, failure_reason, created_at, jobs(title)")
    .in("status", ["failed", "pending", "processing"])
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) throw new Error(`Could not load refunds: ${error.message}`);

  return (data ?? []).map((row) => ({
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.jobs?.title ?? "Untitled",
    status: row.status,
    reason: row.reason,
    amountPaise: row.amount_paise,
    attempts: row.attempts,
    razorpayRefundId: row.razorpay_refund_id,
    failureReason: row.failure_reason,
    createdAt: row.created_at,
    canRetry: row.status === "failed" && row.razorpay_refund_id === null,
  }));
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export type ReportItem = {
  id: string;
  reason: string;
  description: string;
  status: string;
  reporterName: string;
  target: { kind: "profile" | "job" | "message" | "sample" | "delivery"; id: string; label: string };
  resolutionNote: string | null;
  createdAt: string;
};

export async function loadReports(supabase: ServerSupabaseClient, open: boolean): Promise<ReportItem[]> {
  let query = supabase
    .from("reports")
    .select(
      "id, reason, description, status, reporter_id, reported_profile_id, job_id, message_id, sample_id, delivery_id, resolution_note, created_at",
    )
    .order("created_at", { ascending: !open })
    .limit(100);

  query = open ? query.in("status", ["open", "reviewing"]) : query.in("status", ["actioned", "dismissed"]);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load reports: ${error.message}`);

  const rows = data ?? [];
  const names = await loadNames(
    supabase,
    rows.flatMap((row) => [row.reporter_id, row.reported_profile_id]),
  );

  return rows.map((row) => {
    const target: ReportItem["target"] = row.reported_profile_id
      ? { kind: "profile", id: row.reported_profile_id, label: names.get(row.reported_profile_id) ?? "A user" }
      : row.job_id
        ? { kind: "job", id: row.job_id, label: "A project" }
        : row.message_id
          ? { kind: "message", id: row.message_id, label: "A chat message" }
          : row.sample_id
            ? { kind: "sample", id: row.sample_id, label: "A portfolio sample" }
            : { kind: "delivery", id: row.delivery_id ?? "", label: "A delivery" };

    return {
      id: row.id,
      reason: row.reason,
      description: row.description,
      status: row.status,
      reporterName: names.get(row.reporter_id) ?? "Unknown",
      target,
      resolutionNote: row.resolution_note,
      createdAt: row.created_at,
    };
  });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export type CategoryItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: CategoryStatus;
  position: number;
  sampleMin: number;
  sampleMax: number;
  jobsCompleted: number;
  averageBudgetPaise: number | null;
};

export async function loadCategories(supabase: ServerSupabaseClient): Promise<CategoryItem[]> {
  const [categories, completed] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name, description, status, position, sample_min, sample_max")
      .order("position")
      .order("name"),
    supabase.from("jobs").select("category_id, budget_paise").eq("status", "completed").limit(5000),
  ]);

  if (categories.error) throw new Error(`Could not load categories: ${categories.error.message}`);
  if (completed.error) throw new Error(`Could not load category volume: ${completed.error.message}`);

  const volume = new Map<string, { count: number; total: number }>();
  for (const job of completed.data ?? []) {
    if (!job.category_id || job.budget_paise === null) continue;
    const entry = volume.get(job.category_id) ?? { count: 0, total: 0 };
    entry.count += 1;
    entry.total += job.budget_paise;
    volume.set(job.category_id, entry);
  }

  return (categories.data ?? []).map((row) => {
    const stats = volume.get(row.id);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      status: row.status,
      position: row.position,
      sampleMin: row.sample_min,
      sampleMax: row.sample_max,
      jobsCompleted: stats?.count ?? 0,
      averageBudgetPaise: stats && stats.count > 0 ? Math.round(stats.total / stats.count) : null,
    };
  });
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export type SettingItem = {
  key: string;
  value: Json;
  valueType: "int" | "bool" | "text" | "json";
  description: string;
  isPublic: boolean;
  updatedAt: string;
};

export async function loadSettings(supabase: ServerSupabaseClient): Promise<SettingItem[]> {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("key, value, value_type, description, is_public, updated_at")
    .order("key");

  if (error) throw new Error(`Could not load settings: ${error.message}`);

  return (data ?? []).map((row) => ({
    key: row.key,
    value: row.value,
    valueType: (["int", "bool", "text", "json"].includes(row.value_type) ? row.value_type : "json") as SettingItem["valueType"],
    description: row.description,
    isPublic: row.is_public,
    updatedAt: row.updated_at,
  }));
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export type TeamMember = {
  profileId: string;
  fullName: string;
  email: string;
  roleCode: string;
  roleName: string;
  isActive: boolean;
  grantedAt: string;
};

export type ConsoleRole = { code: string; name: string; description: string | null; isSuper: boolean; permissions: string[] };

export async function loadTeam(
  supabase: ServerSupabaseClient,
): Promise<{ members: TeamMember[]; roles: ConsoleRole[] }> {
  const [team, roles] = await Promise.all([supabase.rpc("list_console_team"), supabase.rpc("list_console_roles")]);

  if (team.error) throw new Error(`Could not load the team: ${team.error.message}`);
  if (roles.error) throw new Error(`Could not load roles: ${roles.error.message}`);

  return {
    members: (team.data ?? []).map((row) => ({
      profileId: row.profile_id,
      fullName: row.full_name,
      email: row.email,
      roleCode: row.role_code,
      roleName: row.role_name,
      isActive: row.is_active,
      grantedAt: row.granted_at,
    })),
    roles: (roles.data ?? []).map((row) => ({
      code: row.code,
      name: row.name,
      description: row.description ?? null,
      isSuper: row.is_super,
      permissions: row.permissions ?? [],
    })),
  };
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export type ConsoleMetrics = {
  days: number;
  jobsPosted: number;
  jobsCompleted: number;
  jobsAssigned: number;
  medianHoursToAssign: number | null;
  disputesOpened: number;
  freelancersWithAJob: number;
  freelancersWithRepeat: number;
  clientsWithAJob: number;
  clientsWithRepeat: number;
  gmvPaise: number | null;
  commissionPaise: number | null;
};

function num(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function loadMetrics(supabase: ServerSupabaseClient, days: number): Promise<ConsoleMetrics | null> {
  const { data, error } = await supabase.rpc("console_metrics", { p_days: days });
  if (error) throw new Error(`Could not load analytics: ${error.message}`);
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const row = data as Record<string, unknown>;
  return {
    days: num(row.days),
    jobsPosted: num(row.jobs_posted),
    jobsCompleted: num(row.jobs_completed),
    jobsAssigned: num(row.jobs_assigned),
    medianHoursToAssign: numOrNull(row.median_hours_to_assign),
    disputesOpened: num(row.disputes_opened),
    freelancersWithAJob: num(row.freelancers_with_a_job),
    freelancersWithRepeat: num(row.freelancers_with_repeat),
    clientsWithAJob: num(row.clients_with_a_job),
    clientsWithRepeat: num(row.clients_with_repeat),
    gmvPaise: numOrNull(row.gmv_paise),
    commissionPaise: numOrNull(row.commission_paise),
  };
}

// ---------------------------------------------------------------------------
// Email health
// ---------------------------------------------------------------------------

export type SuppressionItem = {
  id: string;
  email: string;
  reason: string;
  detail: string | null;
  eventCount: number;
  suppressedAt: string;
};

export async function loadSuppressions(supabase: ServerSupabaseClient): Promise<SuppressionItem[]> {
  const { data, error } = await supabase
    .from("email_suppressions")
    .select("id, email, reason, detail, event_count, suppressed_at")
    .is("released_at", null)
    .order("suppressed_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load suppressions: ${error.message}`);

  return (data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    reason: row.reason,
    detail: row.detail,
    eventCount: row.event_count,
    suppressedAt: row.suppressed_at,
  }));
}
