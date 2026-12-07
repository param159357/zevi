import { NextResponse } from "next/server";
import { isCashfreeConfigured, serverEnv } from "@/lib/env";
import { CASHFREE_ORDER_PATTERN } from "@/lib/payments/cashfree";
import { verifyCashfreeSignature } from "@/lib/payments/cashfree-signature";
import { settleCashfreePayment } from "@/lib/payments/cashfree-settle";
import { createServiceRoleClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!isCashfreeConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 64_000) return new Response(null, { status: 413 });
  if (!verifyCashfreeSignature(raw, request.headers.get("x-webhook-timestamp"),
    request.headers.get("x-webhook-signature"), serverEnv.cashfreeSecretKey)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let event;
  try { event = JSON.parse(raw); } catch { return new Response(null, { status: 400 }); }
  // Individual failed attempts must never undo an order's successful payment.
  if (event?.type !== "PAYMENT_SUCCESS_WEBHOOK") return NextResponse.json({ received: true });
  const orderId = event?.data?.order?.order_id;
  if (typeof orderId !== "string" || !CASHFREE_ORDER_PATTERN.test(orderId) ||
      event?.data?.payment?.payment_status !== "SUCCESS") return new Response(null, { status: 400 });
  try {
    const admin = createServiceRoleClient();
    const { data: payment, error } = await admin.from("payments").select("id")
      .eq("provider", "cashfree").eq("cashfree_order_id", orderId).maybeSingle();
    if (error) return new Response(null, { status: 503 });
    if (!payment) return NextResponse.json({ received: true, ignored: true });
    // Independently verify status, amount, currency and reference with Cashfree.
    const result = await settleCashfreePayment(payment.id);
    return NextResponse.json({ received: result.ok }, { status: result.ok ? 200 : 503 });
  } catch { return new Response(null, { status: 503 }); }
}
