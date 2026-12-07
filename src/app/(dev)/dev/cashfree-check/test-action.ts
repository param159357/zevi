"use server";
import { readFile } from "node:fs/promises";
import { fetchCashfreeOrder,fetchCashfreePayments,verifiedCashfreePayment } from "@/lib/payments/cashfree";
export async function checkSandboxOrder(orderId:string){
  if(process.env.NODE_ENV!=="development")throw new Error("Development only");
  const fixture=JSON.parse(await readFile(".next/cashfree-test-session.json","utf8"));
  if(orderId!==fixture.orderId)throw new Error("Unknown test fixture");
  const payments=await fetchCashfreePayments(orderId);
  const order=await fetchCashfreeOrder(orderId);
  const paid=verifiedCashfreePayment(order,payments,orderId,100);
  return paid ? "PASS: Cashfree confirmed SUCCESS; order, currency and ₹1 amount verified by the application's payment verifier." : `Order: ${order.order_status}. Attempts: ${payments.map(p=>p.payment_status).join(", ") || "none"}.`;
}
