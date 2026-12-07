import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cashfreeOrderId, cashfreePaise, getOrCreateCashfreeOrder, verifiedCashfreePayment, type CashfreeOrder, type CashfreePayment } from "./cashfree";
import { verifyCashfreeSignature } from "./cashfree-signature";

const id = "10000000-0000-4000-8000-000000000001";
const orderId = cashfreeOrderId(id);
const order: CashfreeOrder = { order_id: orderId, order_amount: 159.27, order_currency: "INR", order_status: "PAID", payment_session_id: "session" };
const paid: CashfreePayment = { cf_payment_id: "123456", order_id: orderId, payment_amount: 159.27, payment_currency: "INR", payment_status: "SUCCESS" };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("Cashfree amount and identity verification", () => {
  it.each([[159.27,15927], [1.01,101], ["10.1",1010], ["0",0], [1.001,null], [-1,null], [NaN,null], [Infinity,null], [null,null], ["1e3",null]])("converts %s exactly", (input, expected) => {
    expect(cashfreePaise(input)).toBe(expected);
  });
  it("accepts only a successful payment on the paid order", () => expect(verifiedCashfreePayment(order,[paid],orderId,15927)).toEqual(paid));
  it.each(["PENDING","FAILED","USER_DROPPED","NOT_ATTEMPTED"])("does not settle %s", status => {
    expect(verifiedCashfreePayment({...order,order_status:"ACTIVE"},[{...paid,payment_status:status}],orderId,15927)).toBeNull();
  });
  it.each([
    {payment_amount:159.26}, {payment_amount:159.271}, {payment_currency:"USD"}, {order_id:"other"},
    {cf_payment_id:"../123"}, {cf_payment_id:9007199254740992},
  ])("rejects mismatched payment %j", change => expect(() => verifiedCashfreePayment(order,[{...paid,...change}],orderId,15927)).toThrow());
  it.each([{order_currency:"USD"},{order_amount:159},{order_id:"other"},{order_status:"ACTIVE"}])("rejects mismatched order %j", change => {
    expect(() => verifiedCashfreePayment({...order,...change},[paid],orderId,15927)).toThrow();
  });
  it("does not silently choose between two successful charges", () => expect(() => verifiedCashfreePayment(order,[paid,{...paid,cf_payment_id:"999"}],orderId,15927)).toThrow());
  it("ignores an earlier failed attempt when a later attempt succeeds", () => expect(verifiedCashfreePayment(order,[{...paid,payment_status:"FAILED"},paid],orderId,15927)).toEqual(paid));
});

describe("Cashfree webhook signature", () => {
  const raw = '{"amount":159.00}';
  const ts = "1790496000000";
  const secret = "test-only-secret";
  const sig = createHmac("sha256",secret).update(ts+raw).digest("base64");
  it("authenticates the exact raw bytes", () => expect(verifyCashfreeSignature(raw,ts,sig,secret)).toBe(true));
  it("rejects JSON reserialization", () => expect(verifyCashfreeSignature(JSON.stringify(JSON.parse(raw)),ts,sig,secret)).toBe(false));
  it("rejects a changed timestamp or secret", () => {
    expect(verifyCashfreeSignature(raw,"1790496000001",sig,secret)).toBe(false);
    expect(verifyCashfreeSignature(raw,ts,sig,"wrong")).toBe(false);
  });
  it.each([null,"","bad", "A".repeat(44)])("rejects malformed signature %s", signature => expect(verifyCashfreeSignature(raw,ts,signature,secret)).toBe(false));
});

describe("Cashfree order recovery", () => {
  const input={paymentId:id,amountPaise:15927,customerId:"customer",phone:"9999999999",returnUrl:"http://localhost:3000/payments/return"};
  function mockFetch() {
    vi.stubEnv("CASHFREE_APP_ID","test-app"); vi.stubEnv("CASHFREE_SECRET_KEY","test-secret");
    const fetcher=vi.fn(); vi.stubGlobal("fetch",fetcher); return fetcher;
  }
  it("reuses the provider order without creating a second order", async () => {
    const fetcher=mockFetch().mockResolvedValue(Response.json(order));
    expect(await getOrCreateCashfreeOrder(input)).toEqual(order); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("uses a stable order and idempotency key after a not-found lookup", async () => {
    const fetcher=mockFetch().mockResolvedValueOnce(new Response(null,{status:404})).mockResolvedValueOnce(Response.json(order));
    await getOrCreateCashfreeOrder(input);
    const options=fetcher.mock.calls[1][1];
    expect(options.headers["x-idempotency-key"]).toBe(id);
    expect(JSON.parse(options.body)).toMatchObject({order_id:orderId,order_amount:159.27,order_currency:"INR"});
  });
  it("recovers a created order after a lost response", async () => {
    const fetcher=mockFetch().mockResolvedValueOnce(new Response(null,{status:404})).mockRejectedValueOnce(new Error("lost response")).mockResolvedValueOnce(Response.json(order));
    expect(await getOrCreateCashfreeOrder(input)).toEqual(order);
    expect(fetcher.mock.calls.filter(c=>c[1].method==="POST")).toHaveLength(1);
  });
  it.each([401,429,500])("never creates on an uncertain lookup (%s)", async status => {
    const fetcher=mockFetch().mockResolvedValueOnce(new Response(null,{status}));
    await expect(getOrCreateCashfreeOrder(input)).rejects.toThrow(); expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
