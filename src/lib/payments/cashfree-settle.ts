import { revalidatePath } from "next/cache";
import { JOB_ROUTES } from "@/lib/constants/jobs";
import { WORKER_ROUTES } from "@/lib/constants/workers";
import { notifyJobAssigned } from "@/lib/email/events";
import { fetchCashfreeOrder, fetchCashfreePayments, verifiedCashfreePayment } from "./cashfree";
import type { ConfirmPaymentResult } from "./types";
import { createServiceRoleClient } from "@/lib/supabase/server";

/** Used by the signed-in confirmation action and the authenticated webhook. */
export async function settleCashfreePayment(paymentId: string, actorId?: string): Promise<ConfirmPaymentResult> {
  const admin = createServiceRoleClient();
  const { data: payment, error } = await admin.from("payments")
    .select("id, job_id, client_id, provider, cashfree_order_id, amount_paise")
    .eq("id", paymentId).maybeSingle();
  if (error || !payment || payment.provider !== "cashfree" || !payment.cashfree_order_id ||
      (actorId !== undefined && payment.client_id !== actorId)) {
    return { ok: false, error: "We couldn't find that payment for your account.", retryable: false };
  }
  try {
    // Fetch order after attempts so an order paid during these reads cannot be
    // mistaken for an unpaid order. A mismatch is retried, never guessed away.
    const attempts = await fetchCashfreePayments(payment.cashfree_order_id);
    const order = await fetchCashfreeOrder(payment.cashfree_order_id);
    const captured = verifiedCashfreePayment(order, attempts, payment.cashfree_order_id, payment.amount_paise);
    if (!captured) {
      const pending = order.order_status === "PAID" || attempts.some(p => p.payment_status === "PENDING");
      return { ok: false, retryable: !pending && order.order_status === "ACTIVE",
        error: pending ? "Your payment is still being confirmed. Check its status again; please don't pay again."
          : order.order_status === "ACTIVE" ? "Payment hasn't completed. You can reopen the same checkout."
          : "This payment session has closed. Contact support before starting another payment." };
    }
    const { data: assignment, error: settleError } = await admin.rpc("settle_cashfree_job_payment", {
      p_payment_id: payment.id, p_order_id: order.order_id,
      p_gateway_payment_id: String(captured.cf_payment_id), p_amount_paise: payment.amount_paise,
      ...(captured.payment_group ? { p_method: captured.payment_group } : {}),
      ...(actorId ? { p_actor_id: actorId } : {}),
    });
    if (settleError || !assignment) {
      console.error("[cashfree] assignment pending", payment.id, settleError?.code);
      return { ok: false, retryable: false, error: "Payment received, but assignment is not confirmed yet. Check again shortly; please don't pay again." };
    }
    await notifyJobAssigned(payment.job_id);
    revalidatePath(JOB_ROUTES.dashboard);
    revalidatePath(JOB_ROUTES.shortlist(payment.job_id));
    revalidatePath(WORKER_ROUTES.feed);
    revalidatePath(WORKER_ROUTES.job(payment.job_id));
    revalidatePath(WORKER_ROUTES.optIns);
    return { ok: true, workerId: assignment.worker_id };
  } catch (error) {
    console.error("[cashfree] verification unavailable", payment.id, error instanceof Error ? error.message : "unknown");
    return { ok: false, retryable: false, error: "We couldn't confirm the payment status. Check again shortly; please don't pay again." };
  }
}
