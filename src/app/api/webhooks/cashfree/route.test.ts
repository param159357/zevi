import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({read:vi.fn(),settle:vi.fn()}));
vi.mock("@/lib/env",()=>({isCashfreeConfigured:()=>true,serverEnv:{cashfreeSecretKey:"test-secret"}}));
vi.mock("@/lib/supabase/server",()=>({createServiceRoleClient:()=>({from:()=>({select:()=>({eq:()=>({eq:()=>({maybeSingle:mocks.read})})})})})}));
vi.mock("@/lib/payments/cashfree-settle",()=>({settleCashfreePayment:mocks.settle}));
import { POST } from "./route";
const event={type:"PAYMENT_SUCCESS_WEBHOOK",data:{order:{order_id:"zevi_10000000000040008000000000000001"},payment:{payment_status:"SUCCESS"}}};
function request(value:unknown,valid=true){
  const raw=JSON.stringify(value); const timestamp="1790496000000";
  return new Request("http://localhost/api/webhooks/cashfree",{method:"POST",body:raw,headers:{
    "x-webhook-timestamp":timestamp,"x-webhook-signature":valid?createHmac("sha256","test-secret").update(timestamp+raw).digest("base64"):"invalid"
  }});
}
beforeEach(()=>{vi.clearAllMocks();mocks.read.mockResolvedValue({data:{id:"payment"},error:null});mocks.settle.mockResolvedValue({ok:true,workerId:"worker"});});
describe("Cashfree webhook",()=>{
  it("rejects forged callbacks before database access",async()=>{
    expect((await POST(request(event,false))).status).toBe(401);expect(mocks.read).not.toHaveBeenCalled();
  });
  it("ignores late failed-attempt events",async()=>{
    expect((await POST(request({...event,type:"PAYMENT_FAILED_WEBHOOK"}))).status).toBe(200);expect(mocks.settle).not.toHaveBeenCalled();
  });
  it("reconciles an authenticated success through the shared server path",async()=>{
    expect((await POST(request(event))).status).toBe(200);expect(mocks.settle).toHaveBeenCalledWith("payment");
  });
  it("asks Cashfree to retry if persistence is unavailable",async()=>{
    mocks.settle.mockResolvedValue({ok:false});expect((await POST(request(event))).status).toBe(503);
  });
  it("acknowledges unrelated merchant orders without assigning anything",async()=>{
    mocks.read.mockResolvedValue({data:null,error:null});expect((await POST(request(event))).status).toBe(200);expect(mocks.settle).not.toHaveBeenCalled();
  });
});
