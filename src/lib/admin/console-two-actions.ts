"use server";

/**
 * Console stage 2 decisions. Each one: re-derive the actor from the session,
 * check the permission for the page, call the service-role function (which
 * checks the permission again from the actor id and writes the audit row),
 * then turn its status into a sentence. The actor is never read from a form.
 */

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/types/database.types";

export type ConsoleFormState = { status: "idle" | "error" | "done"; message: string | null };

type CategoryStatus = Database["public"]["Enums"]["category_status"];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COMMON: Record<string, string> = {
  forbidden: "You no longer have permission to do this.",
  not_found: "That item no longer exists. Reload the page.",
  note_required: "Write a short note. It goes in the audit log.",
  reason_required: "Write a short reason. It goes in the audit log.",
};

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function fail(message: string): ConsoleFormState {
  return { status: "error", message };
}

function interpret(
  status: unknown,
  error: { code?: string; message: string } | null,
  context: string,
  ok: Record<string, string>,
  messages: Record<string, string>,
): ConsoleFormState {
  if (error) {
    console.error(`[console] ${context} failed ${error.code ?? "?"}: ${error.message}`);
    return fail("We couldn't save that. Try again.");
  }
  const key = String(status);
  if (key in ok) return { status: "done", message: ok[key] };
  return fail(messages[key] ?? COMMON[key] ?? "We couldn't save that. Try again.");
}

// ---------------------------------------------------------------------------

export async function retryRefund(_previous: ConsoleFormState, formData: FormData): Promise<ConsoleFormState> {
  const context = await requireAdmin("manage_payouts");
  const refundId = field(formData, "refundId");
  const note = field(formData, "note");
  if (!UUID_PATTERN.test(refundId)) return fail(COMMON.not_found);
  if (note.length < 3) return fail(COMMON.note_required);

  const { data, error } = await createServiceRoleClient().rpc("retry_failed_refund", {
    p_refund_id: refundId,
    p_actor_id: context.user.id,
    p_note: note,
  });

  const result = interpret(data, error, `retry_failed_refund ${refundId}`, {
    queued: "Back in the queue. The refund run will try again within 15 minutes.",
  }, {
    not_failed: "This refund isn't in the failed state any more.",
    accepted_by_gateway:
      "Razorpay accepted this refund and the bank rejected it. Retrying would send a second refund to the same card, so contact the client instead.",
  });
  if (result.status === "done") revalidatePath(ADMIN_ROUTES.refunds);
  return result;
}

export async function resolveReportAction(_previous: ConsoleFormState, formData: FormData): Promise<ConsoleFormState> {
  const context = await requireAdmin("resolve_reports");
  const reportId = field(formData, "reportId");
  const outcome = field(formData, "outcome");
  const note = field(formData, "note");
  if (!UUID_PATTERN.test(reportId)) return fail(COMMON.not_found);
  if (!["reviewing", "actioned", "dismissed"].includes(outcome)) return fail("Choose an outcome.");
  if (note.length < 3) return fail(COMMON.note_required);

  const { data, error } = await createServiceRoleClient().rpc("resolve_report", {
    p_report_id: reportId,
    p_actor_id: context.user.id,
    p_outcome: outcome,
    p_note: note,
  });

  const result = interpret(data, error, `resolve_report ${reportId}`, {
    reviewing: "Marked as being reviewed.",
    actioned: "Closed as actioned.",
    dismissed: "Dismissed.",
  }, {
    already_closed: "This report is already closed.",
    invalid_outcome: "Choose an outcome.",
  });
  if (result.status === "done") {
    revalidatePath(ADMIN_ROUTES.reports);
    revalidatePath(ADMIN_ROUTES.home);
  }
  return result;
}

export async function saveCategoryAction(_previous: ConsoleFormState, formData: FormData): Promise<ConsoleFormState> {
  const context = await requireAdmin("manage_categories");
  const categoryId = field(formData, "categoryId");
  const status = field(formData, "status");
  const sampleMin = Number(field(formData, "sampleMin"));
  const sampleMax = Number(field(formData, "sampleMax"));
  const position = Number(field(formData, "position") || "0");
  const reason = field(formData, "reason");

  if (!["active", "hidden", "retired"].includes(status)) return fail("Choose a status.");
  if (!Number.isInteger(sampleMin) || !Number.isInteger(sampleMax)) return fail("Sample counts must be whole numbers.");
  if (reason.length < 3) return fail(COMMON.reason_required);

  const { data, error } = await createServiceRoleClient().rpc("save_category", {
    p_actor_id: context.user.id,
    p_category_id: UUID_PATTERN.test(categoryId) ? categoryId : null,
    p_name: field(formData, "name"),
    p_slug: field(formData, "slug"),
    p_description: field(formData, "description"),
    p_status: status as CategoryStatus,
    p_sample_min: sampleMin,
    p_sample_max: sampleMax,
    p_position: Number.isInteger(position) ? position : 0,
    p_reason: reason,
  });

  const result = interpret(data, error, `save_category ${categoryId || "new"}`, {
    created: "Category added.",
    updated: "Category saved.",
  }, {
    invalid_name: "Give the category a name of up to 60 characters.",
    invalid_slug: "The URL name can only use lowercase letters, numbers and single hyphens.",
    invalid_samples: "Samples: the minimum must be at least 1, and the maximum between the minimum and 20.",
    slug_taken: "Another category already uses that URL name.",
  });
  if (result.status === "done") revalidatePath(ADMIN_ROUTES.categories);
  return result;
}

export async function updateSettingAction(_previous: ConsoleFormState, formData: FormData): Promise<ConsoleFormState> {
  const context = await requireAdmin("manage_settings");
  const key = field(formData, "key");
  const valueType = field(formData, "valueType");
  const raw = field(formData, "value");
  const reason = field(formData, "reason");
  if (reason.length < 3) return fail(COMMON.reason_required);

  let value: Json;
  if (valueType === "int") {
    if (!/^-?\d+$/.test(raw)) return fail("Enter a whole number.");
    value = Number(raw);
  } else if (valueType === "bool") {
    if (raw !== "true" && raw !== "false") return fail("Choose on or off.");
    value = raw === "true";
  } else if (valueType === "text") {
    value = raw;
  } else {
    try {
      value = JSON.parse(raw) as Json;
    } catch {
      return fail("That isn't valid JSON.");
    }
  }

  const { data, error } = await createServiceRoleClient().rpc("update_platform_setting", {
    p_actor_id: context.user.id,
    p_key: key,
    p_value: value,
    p_reason: reason,
  });

  const result = interpret(data, error, `update_platform_setting ${key}`, {
    updated: "Saved.",
    unchanged: "That's already the current value.",
  }, {
    invalid_value: "That value doesn't match this setting's type.",
  });
  if (result.status === "done") revalidatePath(ADMIN_ROUTES.settings);
  return result;
}

export async function setMemberAction(_previous: ConsoleFormState, formData: FormData): Promise<ConsoleFormState> {
  const context = await requireAdmin("manage_admins");
  const email = field(formData, "email");
  const roleCode = field(formData, "roleCode");
  const active = field(formData, "active") !== "false";
  const reason = field(formData, "reason");
  if (!email.includes("@")) return fail("Enter the email address of an existing Zevi account.");
  if (!roleCode) return fail("Choose a role.");
  if (reason.length < 3) return fail(COMMON.reason_required);

  const { data, error } = await createServiceRoleClient().rpc("set_console_member", {
    p_actor_id: context.user.id,
    p_email: email,
    p_role_code: roleCode,
    p_active: active,
    p_reason: reason,
  });

  const result = interpret(data, error, `set_console_member`, {
    granted: "Added to the console.",
    updated: "Role updated.",
    revoked: "Removed from the console.",
  }, {
    no_such_account: "No Zevi account uses that email. They need to sign up first.",
    cannot_change_self: "You can't change your own access. Ask another admin.",
    no_such_role: "That role doesn't exist.",
    last_super_admin: "This is the last active super admin. Add another one first.",
    not_a_member: "That person isn't in the console.",
  });
  if (result.status === "done") revalidatePath(ADMIN_ROUTES.team);
  return result;
}

export async function releaseSuppressionAction(
  _previous: ConsoleFormState,
  formData: FormData,
): Promise<ConsoleFormState> {
  const context = await requireAdmin("manage_users");
  const email = field(formData, "email");
  const reason = field(formData, "reason");
  if (!email.includes("@")) return fail(COMMON.not_found);
  if (reason.length < 3) return fail(COMMON.reason_required);

  const { data, error } = await createServiceRoleClient().rpc("release_email_suppression", {
    p_email: email,
    p_admin_id: context.user.id,
    p_reason: reason,
  });

  const status = Array.isArray(data) ? data[0]?.status : null;
  const result = interpret(status, error, "release_email_suppression", {
    released: "Released. Emails to this address will send again.",
  }, {
    already_released: "This address was already released.",
  });
  if (result.status === "done") revalidatePath(ADMIN_ROUTES.email);
  return result;
}
