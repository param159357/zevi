import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ read:vi.fn(), rpc:vi.fn(), order:vi.fn(), payments:vi.fn(), notify:vi.fn(), revalidate:vi.fn() }));
vi.mock("@/lib/supabase/server",()=>({createServiceRoleClient:()=>({from:()=>({select:()=>({eq:()=>({maybeSingle:mocks.read})})}),rpc:mocks.rpc})}));
vi.mock("next/cache",()=>({revalidatePath:mocks.revalidate}));
vi.mock("@/lib/email/events",()=>({notifyJobAssigned:mocks.notify}));
vi.mock("./cashfree",async original=>({...await original<typeof import("./cashfree")>(),fetchCashfreeOrder:mocks.order,fetchCashfreePayments:mocks.payments}));
import { settleCashfreePayment } from "./cashfree-settle";
const row={id:"payment",job_id:"job",client_id:"client",provider:"cashfree",cashfree_order_id:"order",amount_paise:53540};
const order={order_id:"order",order_amount:535.4,order_currency:"INR",order_status:"PAID"};
const paid={order_id:"order",payment_amount:535.4,payment_currency:"INR",payment_status:"SUCCESS",cf_payment_id:"1234",payment_group:"upi"};
beforeEach(()=>{
  vi.clearAllMocks();
  mocks.read.mockResolvedValue({data:row,error:null});
  mocks.order.mockResolvedValue(order); mocks.payments.mockResolvedValue([paid]);
  mocks.rpc.mockResolvedValue({data:{worker_id:"worker"},error:null});
  mocks.notify.mockResolvedValue(undefined);
});
describe("Cashfree settlement boundary",()=>{
  it("blocks another client before contacting the provider",async()=>{
    expect((await settleCashfreePayment("payment","other" )).ok).toBe(false);
    expect(mocks.order).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("does not settle a Razorpay record",async()=>{
    mocks.read.mockResolvedValue({data:{...row,provider:"razorpay"}});
    expect((await settleCashfreePayment("payment","client")).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("confirms through the atomic settlement RPC and notifies",async()=>{
    expect(await settleCashfreePayment("payment","client")).toEqual({ok:true,workerId:"worker"});
    expect(mocks.rpc).toHaveBeenCalledWith("settle_cashfree_job_payment",expect.objectContaining({p_payment_id:"payment",p_gateway_payment_id:"1234",p_amount_paise:53540,p_actor_id:"client"}));
    expect(mocks.notify).toHaveBeenCalledWith("job");
  });
  it("does not offer another payment while a bank response is pending",async()=>{
    mocks.order.mockResolvedValue({...order,order_status:"ACTIVE"});
    mocks.payments.mockResolvedValue([{...paid,payment_status:"PENDING"}]);
    expect(await settleCashfreePayment("payment","client")).toMatchObject({ok:false,retryable:false});
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("a declined attempt can reopen the existing order without failing the reservation",async()=>{
    mocks.order.mockResolvedValue({...order,order_status:"ACTIVE"});
    mocks.payments.mockResolvedValue([{...paid,payment_status:"FAILED"}]);
    expect(await settleCashfreePayment("payment","client")).toMatchObject({ok:false,retryable:true});
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("provider inconsistency never causes a second charge",async()=>{
    mocks.payments.mockResolvedValue([]);
    expect(await settleCashfreePayment("payment","client")).toMatchObject({ok:false,retryable:false});
  });
  it("database failure after success offers checking, not another payment",async()=>{
    mocks.rpc.mockResolvedValue({data:null,error:{code:"test"}});
    expect(await settleCashfreePayment("payment","client")).toMatchObject({ok:false,retryable:false});
    expect(mocks.notify).not.toHaveBeenCalled();
  });
  it("wrong amount never reaches the ledger",async()=>{
    mocks.payments.mockResolvedValue([{...paid,payment_amount:535.41}]);
    expect((await settleCashfreePayment("payment","client")).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
