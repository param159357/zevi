"use server";

// Cashfree checkout. Session ownership and prices are always derived server-side.
import { requireRole } from "@/lib/auth/session";
import { isCashfreeConfigured, getSiteUrl } from "@/lib/env";
import { PICKABLE_OPT_IN_STATUSES } from "@/lib/matching/shortlist";
import { quoteJob } from "@/lib/payments/quote";
import { cashfreeOrderId, cashfreePaise, fetchCashfreePayments, getOrCreateCashfreeOrder } from "@/lib/payments/cashfree";
import { settleCashfreePayment } from "@/lib/payments/cashfree-settle";
import type { ConfirmPaymentResult, StartPaymentResult } from "@/lib/payments/types";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAYMENT_UNAVAILABLE =
  "Card payments aren't switched on for this deployment yet, so this job can't be assigned.";

/**
 * A raise out of `open_job_payment`, as a sentence. Every one is reachable
 * without a bug — a worker who withdrew while the client was reading, a second
 * tab, a job that expired mid-decision. The log keeps the original.
 */
function describeRpcError(
  error: { code?: string; message: string },
  context: string,
): string {
  console.error(`[payments] ${context} failed ${error.code ?? "?"}: ${error.message}`);

  if (error.message.includes("already has an active assignment")) {
    return "This job already has a worker on it. Reload to see who.";
  }
  if (error.message.includes("already has a payment in flight")) {
    return "There's already a payment being taken for this job. Reload before trying again.";
  }
  if (
    error.message.includes("cannot be paid for") ||
    error.message.includes("cannot be assigned")
  ) {
    return "This job isn't open any more. Reload to see where it got to.";
  }
  if (error.message.includes("cannot be selected")) {
    return "That worker has withdrawn. Reload to see who's still available.";
  }
  if (error.message.includes("is not eligible to take work")) {
    return "That worker can't take this job any more. Pick someone else.";
  }
  if (error.code === "42501" || error.message.includes("only the client")) {
    return "That job isn't yours to assign.";
  }
  return "We couldn't set that payment up. Try again.";
}

// ---------------------------------------------------------------------------
// Opening the charge
// ---------------------------------------------------------------------------

export async function startJobPayment(input: {
  jobId: string;
  optInId: string;
}): Promise<StartPaymentResult> {
  const context = await requireRole("client");
  const supabase = await createClient();

  if (!isCashfreeConfigured()) {
    console.error(
      "[payments] Cashfree sandbox credentials are not set.",
    );
    return { ok: false, error: PAYMENT_UNAVAILABLE };
  }

  if (!UUID_PATTERN.test(input.jobId) || !UUID_PATTERN.test(input.optInId)) {
    return { ok: false, error: "That job doesn't exist." };
  }

  // `clients read opt-ins on their own jobs` is what returns this, so a job
  // that is not theirs comes back empty rather than forbidden. The worker is
  // read off the row — the browser never names who is being hired.
  const { data: optIn, error: optInError } = await supabase
    .from("job_opt_ins")
    .select("id, worker_id, status")
    .eq("id", input.optInId)
    .eq("job_id", input.jobId)
    .maybeSingle();

  if (optInError) {
    console.error(`[payments] could not read opt-in ${input.optInId}: ${optInError.message}`);
    return { ok: false, error: "We couldn't check that opt-in. Try again." };
  }

  if (!optIn) {
    return { ok: false, error: "That worker isn't on this job's list. Reload the page." };
  }

  if (!PICKABLE_OPT_IN_STATUSES.includes(optIn.status)) {
    return {
      ok: false,
      error:
        optIn.status === "withdrawn"
          ? "That worker has withdrawn. Reload to see who's still available."
          : "This job has already been assigned. Reload to see who's on it.",
    };
  }

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, title, budget_paise, status")
    .eq("id", input.jobId)
    .maybeSingle();

  if (jobError || !job) {
    console.error(
      `[payments] could not read job ${input.jobId}: ${jobError?.message ?? "no row"}`,
    );
    return { ok: false, error: "We couldn't load that job. Reload the page." };
  }

  // `jobs_publishable` guarantees both on anything past draft. A draft has no
  // opt-ins to pay for, so this is a reload, not a validation message.
  if (job.budget_paise === null || job.title === null) {
    return { ok: false, error: "This job isn't finished being posted yet." };
  }

  // The price the client is charged is computed here, from the job's own budget
  // and the rates in effect — never from anything the page was handed.
  let quote;
  try {
    quote = await quoteJob(supabase, job.budget_paise);
  } catch (error) {
    console.error("[payments] could not price the job:", error);
    return { ok: false, error: "We couldn't work out the price for this job. Try again." };
  }

  const admin = createServiceRoleClient();

  // Freezes the price, refuses a second charge, and returns either a fresh
  // payment row or the live one this client already has open.
  // Returns one `payments` row, not a set, so there is no `.single()` here —
  // PostgREST hands back the composite directly.
  const { data: payment, error: openError } = await admin.rpc("open_cashfree_job_payment", {
    p_job_id: input.jobId,
    p_opt_in_id: optIn.id,
    p_actor_id: context.user.id,
    p_slab_id: quote.slabId,
    p_tax_rate_id: quote.taxRateId,
    p_price: quote.price,
  });

  if (openError || !payment) {
    return {
      ok: false,
      error: openError
        ? describeRpcError(openError, `open_job_payment on ${input.jobId}`)
        : "We couldn't set that payment up. Try again.",
    };
  }

  if (payment.provider !== "cashfree" || payment.cashfree_order_id !== cashfreeOrderId(payment.id)) {
    return { ok: false, error: "An earlier payment needs to be checked before opening checkout." };
  }
  if (!context.profile.mobile) return { ok: false, error: "Verify your mobile number before paying." };
  try {
    const order = await getOrCreateCashfreeOrder({
      paymentId: payment.id,
      amountPaise: payment.amount_paise,
      customerId: context.user.id,
      phone: context.profile.mobile,
      returnUrl: getSiteUrl() + "/payments/return?payment_id=" + payment.id,
    });
    if (order.order_id !== payment.cashfree_order_id || order.order_currency !== "INR" ||
        cashfreePaise(order.order_amount) !== payment.amount_paise) {
      return { ok: false, error: "The payment details could not be verified. Please contact support." };
    }
    if (order.order_status === "PAID") {
      const settled = await settleCashfreePayment(payment.id, context.user.id);
      return settled.ok ? { ok: true, assignedWorkerId: settled.workerId }
        : { ok: false, error: settled.error, paymentId: payment.id };
    }
    if (order.order_status !== "ACTIVE" || !order.payment_session_id) {
      return { ok: false, error: "This payment session is closed. Contact support to reconcile it before starting another payment." };
    }
    const attempts = await fetchCashfreePayments(order.order_id);
    if (attempts.some(attempt => ["PENDING", "SUCCESS"].includes(attempt.payment_status))) {
      const settled = await settleCashfreePayment(payment.id, context.user.id);
      return settled.ok ? { ok: true, assignedWorkerId: settled.workerId }
        : { ok: false, error: settled.error, paymentId: payment.id };
    }
    return { ok: true, checkout: {
      paymentId: payment.id, paymentSessionId: order.payment_session_id,
      mode: "sandbox", amountPaise: payment.amount_paise,
    } };
  } catch (error) {
    // Do not fail the reservation: Cashfree may have created the order even if
    // the response was lost. The next open recovers the same deterministic id.
    console.error("[cashfree] checkout unavailable", error instanceof Error ? error.message : "unknown");
    return { ok: false, error: "We couldn't reach the payment provider. Please retry; we'll reuse this payment." };
  }
}

export async function confirmJobPayment(input: { paymentId: string }): Promise<ConfirmPaymentResult> {
  const context = await requireRole("client");
  if (!isCashfreeConfigured()) return { ok: false, error: PAYMENT_UNAVAILABLE, retryable: false };
  if (!UUID_PATTERN.test(input.paymentId)) return { ok: false, error: "Invalid payment reference.", retryable: false };
  return settleCashfreePayment(input.paymentId, context.user.id);
}
