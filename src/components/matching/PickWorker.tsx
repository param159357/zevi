"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { JOB_ROUTES } from "@/lib/constants/jobs";
import { SHORTLIST_PICKED_PARAM } from "@/lib/constants/matching";
import { confirmJobPayment, startJobPayment } from "@/lib/payments/actions";
import { loadCashfreeCheckout } from "@/lib/payments/checkout-client";
import { formatPaise } from "@/lib/utils/money";

export function PickWorker({ jobId, optInId, workerName, clientTotalPaise }: {
  jobId: string; optInId: string; workerName: string; clientTotalPaise: number | null;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [needsCheck, setNeedsCheck] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  function assigned(workerId: string) {
    router.replace(`${JOB_ROUTES.shortlist(jobId)}?${SHORTLIST_PICKED_PARAM}=${workerId}`);
    router.refresh();
  }
  async function check(id: string) {
    const result = await confirmJobPayment({ paymentId: id });
    if (!mounted.current) return;
    if (result.ok) assigned(result.workerId);
    else { setMessage(result.error); setNeedsCheck(!result.retryable); }
  }
  async function pay(checkOnly = false) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage(null);
    try {
      if (checkOnly && paymentId) { await check(paymentId); return; }
      const started = await startJobPayment({ jobId, optInId });
      if (!mounted.current) return;
      if (!started.ok) {
        setMessage(started.error);
        if (started.paymentId) { setPaymentId(started.paymentId); setNeedsCheck(true); }
        return;
      }
      if ("assignedWorkerId" in started) { assigned(started.assignedWorkerId); return; }
      const checkout = started.checkout;
      setPaymentId(checkout.paymentId);
      const Cashfree = await loadCashfreeCheckout();
      if (!mounted.current) return;
      if (!Cashfree) { setMessage("We couldn't load checkout. Check your connection and try again."); return; }
      // Neither SDK success nor closing the modal proves money moved.
      setNeedsCheck(true);
      try {
        await Cashfree({ mode: checkout.mode }).checkout({ paymentSessionId: checkout.paymentSessionId, redirectTarget: "_modal" });
      } finally { await check(checkout.paymentId); }
    } catch {
      if (mounted.current) setMessage("We couldn't complete the request. Check payment status before trying again.");
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <div className="space-y-3" aria-busy={busy}>
      {message && <p className="text-danger text-xs" role="alert">{message}</p>}
      {needsCheck && paymentId ? (
        <Button variant="secondary" disabled={busy} onClick={() => void pay(true)}>{busy ? "Checking payment…" : "Check payment status"}</Button>
      ) : confirming ? (
        <div className="border-border bg-surface-muted space-y-3 rounded-lg border p-3">
          <p className="text-sm">Assign this job to {workerName}{clientTotalPaise === null ? "" : ` and pay ${formatPaise(clientTotalPaise)}`}? The job is assigned after payment is confirmed.</p>
          <p className="text-muted text-xs">Cashfree sandbox · test payments only. No real money is collected.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => void pay()}>{busy ? "Processing…" : "Continue to Cashfree"}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>Back</Button>
          </div>
        </div>
      ) : <Button variant="secondary" disabled={busy} onClick={() => setConfirming(true)}>Pick {workerName}</Button>}
    </div>
  );
}
