import { serverEnv } from "@/lib/env";

// Pinned to the version used by Cashfree's hosted checkout integration guide.
const API = "https://sandbox.cashfree.com/pg";
export const CASHFREE_ORDER_PATTERN = /^zevi_[0-9a-f]{32}$/;
export const cashfreeOrderId = (paymentId: string) => `zevi_${paymentId.replaceAll("-", "")}`;

export type CashfreeOrder = {
  order_id: string;
  order_amount: number;
  order_currency: string;
  order_status: string;
  payment_session_id: string;
};
export type CashfreePayment = {
  cf_payment_id: string | number;
  order_id: string;
  payment_amount: number;
  payment_currency: string;
  payment_status: string;
  payment_group?: string;
};

export class CashfreeError extends Error {
  constructor(public readonly status: number) {
    super(`Cashfree request failed (${status})`);
  }
}

async function request<T>(path: string, body?: object, idempotencyKey?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2025-01-01",
        "x-client-id": serverEnv.cashfreeAppId,
        "x-client-secret": serverEnv.cashfreeSecretKey,
        ...(idempotencyKey ? { "x-idempotency-key": idempotencyKey } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new CashfreeError(0);
  }
  if (!response.ok) throw new CashfreeError(response.status);
  return response.json() as Promise<T>;
}

function orderPath(id: string) {
  if (!CASHFREE_ORDER_PATTERN.test(id)) throw new Error("Invalid Cashfree order reference");
  return `/orders/${id}`;
}
export const fetchCashfreeOrder = (id: string) => request<CashfreeOrder>(orderPath(id));
export const fetchCashfreePayments = (id: string) => request<CashfreePayment[]>(`${orderPath(id)}/payments`);

/** Exact decimal boundary: never round a mismatched gateway amount into a match. */
export function cashfreePaise(amount: unknown): number | null {
  if (typeof amount !== "number" && typeof amount !== "string") return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));
  if (!match) return null;
  const value = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(value) ? value : null;
}

export function verifiedCashfreePayment(order: CashfreeOrder, payments: CashfreePayment[], orderId: string, amountPaise: number) {
  if (order.order_id !== orderId || order.order_currency !== "INR" ||
      cashfreePaise(order.order_amount) !== amountPaise) throw new Error("Cashfree order mismatch");
  const successes = payments.filter(p => p.payment_status === "SUCCESS");
  if (successes.length > 1) throw new Error("Multiple successful Cashfree payments require reconciliation");
  const payment = successes[0];
  if (!payment) return null;
  if (order.order_status !== "PAID" || payment.order_id !== orderId ||
      payment.payment_currency !== "INR" || cashfreePaise(payment.payment_amount) !== amountPaise ||
      !/^\d+$/.test(String(payment.cf_payment_id)) ||
      (typeof payment.cf_payment_id === "number" && !Number.isSafeInteger(payment.cf_payment_id))) {
    throw new Error("Cashfree payment mismatch");
  }
  return payment;
}

export async function getOrCreateCashfreeOrder(input: {
  paymentId: string; amountPaise: number; customerId: string;
  phone: string; returnUrl: string;
}): Promise<CashfreeOrder> {
  const orderId = cashfreeOrderId(input.paymentId);
  try {
    return await fetchCashfreeOrder(orderId);
  } catch (error) {
    // A timeout is not evidence that an order does not exist.
    if (!(error instanceof CashfreeError) || error.status !== 404) throw error;
  }
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise < 100) throw new Error("Invalid payment amount");
  try {
    return await request<CashfreeOrder>("/orders", {
      order_id: orderId,
      order_amount: input.amountPaise / 100,
      order_currency: "INR",
      customer_details: { customer_id: input.customerId, customer_phone: input.phone },
      order_meta: { return_url: input.returnUrl },
    }, input.paymentId);
  } catch (error) {
    // Concurrent opens, a lost response, or an idempotency replay: recover only
    // this deterministic order, never mint another id.
    try { return await fetchCashfreeOrder(orderId); } catch { throw error; }
  }
}
