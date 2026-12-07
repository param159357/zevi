"use client";
import { useState } from "react";
import { loadCashfreeCheckout } from "@/lib/payments/checkout-client";
import { checkSandboxOrder } from "./test-action";
export function SandboxCheckout({paymentSessionId,orderId}:{paymentSessionId:string;orderId:string}) {
  const [result,setResult]=useState("Test only. This ₹1 sandbox order does not assign a real project or move money.");
  return <main className="mx-auto max-w-xl space-y-4 p-10"><h1>Cashfree sandbox verification</h1><p>{result}</p>
    <button onClick={async()=>{ const Cashfree=await loadCashfreeCheckout(); if(!Cashfree){setResult("SDK unavailable");return;} await Cashfree({mode:"sandbox"}).checkout({paymentSessionId,redirectTarget:"_self"});}}>Open test checkout</button>
    <button onClick={async()=>setResult(await checkSandboxOrder(orderId))}>Check test payment</button>
  </main>;
}
