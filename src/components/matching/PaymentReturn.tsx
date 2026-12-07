"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { confirmJobPayment } from "@/lib/payments/actions";

export function PaymentReturn({ paymentId }: { paymentId: string }) {
  const [message, setMessage] = useState("Checking your payment with Cashfree…");
  const [busy, setBusy] = useState(true);
  const [success, setSuccess] = useState(false);
  const pending = useRef(false);
  const check = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await confirmJobPayment({ paymentId });
      setSuccess(result.ok);
      setMessage(result.ok ? "Payment confirmed. Your worker has been assigned." : result.error);
    } catch { setMessage("We couldn't check your payment. Please check again before paying again."); }
    finally { pending.current = false; setBusy(false); }
  }, [paymentId]);
  useEffect(() => { void check(); }, [check]);
  return <div className="space-y-5">
    <h1 className="text-2xl font-semibold">{success ? "Payment confirmed" : "Payment status"}</h1>
    <p role="status" aria-live="polite">{message}</p>
    {!success && <Button disabled={busy} onClick={() => void check()}>{busy ? "Checking…" : "Check again"}</Button>}
    <p><Link className="underline" href="/dashboard">Return to your projects</Link></p>
  </div>;
}
