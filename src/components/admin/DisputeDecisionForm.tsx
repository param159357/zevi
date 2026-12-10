"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";
import { TextField } from "@/components/ui/TextField";
import { resolveDispute } from "@/lib/admin/decisions";
import type { DisputeFormState, DisputeOutcome } from "@/lib/admin/types";
import { formatPaise } from "@/lib/utils/money";

const IDLE: DisputeFormState = { status: "idle" };

/**
 * Spec §11's three outcomes, and no fourth.
 *
 * The reviewer picks the outcome first and the note is required either way,
 * which is spec §7's "required internal note on every decision" — including on
 * a release, which is the one people would skip. Six months later the note is
 * the only thing that says why.
 *
 * The split share is a percentage of the *budget*, shown resolved into rupees
 * as it is typed. Basis points are what the column stores and are nobody's unit
 * of thought; a reviewer who means "give the client 60%" should see ₹600 of
 * ₹1,000 before they commit to it.
 */
export function DisputeDecisionForm({
  disputeId,
  budgetPaise,
  escrowHeldPaise,
  clientRefundCapBps,
  canResolve,
}: {
  disputeId: string;
  budgetPaise: number;
  escrowHeldPaise: number | null;
  /** Spec §5's ceiling, when a late cancellation opened this case. */
  clientRefundCapBps: number | null;
  canResolve: boolean;
}) {
  const [state, formAction] = useActionState(resolveDispute, IDLE);
  const [outcome, setOutcome] = useState<DisputeOutcome | null>(null);

  // Whole percents, because the column is basis points and the screen is not —
  // asking a person to type 6000 to mean 60% is how a client gets 6% of their
  // money back at four in the afternoon.
  const capPercent = clientRefundCapBps === null ? 100 : Math.floor(clientRefundCapBps / 100);
  const [clientPercent, setClientPercent] = useState(Math.min(50, capPercent));

  if (!canResolve) {
    return (
      <Alert tone="info">
        You can read this case but not decide it. Deciding needs the
        <code className="mx-1 text-xs">resolve_disputes</code> permission.
      </Alert>
    );
  }

  if (escrowHeldPaise === null) {
    return (
      <Alert tone="error">
        Escrow on this job is no longer held, so there is nothing here to divide. A dispute
        raised after acceptance needs the freelancer&rsquo;s earning reversed, which is not built —
        this one has to be settled by hand.
      </Alert>
    );
  }

  const clientShare = Math.floor((budgetPaise * Math.round(clientPercent)) / 100);
  const workerShare = budgetPaise - clientShare;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="disputeId" value={disputeId} />

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      {clientRefundCapBps === null ? null : (
        <Alert tone="info">
          This case came from a cancellation more than half way through the deadline, so
          spec §5 caps the client at {capPercent}% of the budget —{" "}
          {formatPaise(Math.floor((budgetPaise * capPercent) / 100))}. A full refund is not
          available on it, and <code className="text-xs">resolve_dispute()</code> refuses
          anything above the cap whatever this form sends.
        </Alert>
      )}

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Outcome</legend>

        <div className="grid gap-2 sm:grid-cols-3">
          <OutcomeChoice
            value="release"
            label="Release"
            detail={`All ${formatPaise(budgetPaise)} to the freelancer.`}
            checked={outcome === "release"}
            onSelect={setOutcome}
          />
          {/* A refund is 100% to the client, so a capped case cannot have one.
              Taken off the screen rather than shown and refused on submit. */}
          {capPercent >= 100 ? (
            <OutcomeChoice
              value="refund"
              label="Refund"
              detail={`All ${formatPaise(budgetPaise)} back to the client.`}
              checked={outcome === "refund"}
              onSelect={setOutcome}
            />
          ) : null}
          <OutcomeChoice
            value="split"
            label="Split"
            detail={
              capPercent >= 100
                ? "Divide it between them."
                : `Divide it — up to ${capPercent}% to the client.`
            }
            checked={outcome === "split"}
            onSelect={setOutcome}
          />
        </div>
      </fieldset>

      {outcome === "split" ? (
        <div className="border-border space-y-2 rounded-lg border p-3">
          <TextField
            name="clientPercent"
            label="The client's share"
            type="number"
            min={0}
            max={capPercent}
            step={1}
            value={clientPercent}
            onChange={(event) => setClientPercent(Number(event.target.value))}
            error={state.fieldErrors?.clientPercent}
            hint={
              capPercent >= 100
                ? "Whole percents. The rest goes to the freelancer."
                : `Whole percents, up to ${capPercent}. The rest goes to the worker.`
            }
          />
          <p className="text-muted text-sm">
            Client {formatPaise(clientShare)} · freelancer {formatPaise(workerShare)}, before the
            freelancer&rsquo;s commission and GST come out of their half.
          </p>
        </div>
      ) : null}

      <TextArea
        name="decisionNote"
        label="Internal note"
        rows={3}
        maxLength={2000}
        error={state.fieldErrors?.decisionNote}
        hint="Required on every outcome, including a release. Permanent, and read against both histories later."
      />

      {outcome === "refund" || outcome === "split" ? (
        <Alert tone="info">
          The client&rsquo;s share becomes a queued refund. Razorpay&rsquo;s refund API is not
          wired up, so the money does not leave the platform account today — the refund row is
          the instruction, and someone has to carry it out.
        </Alert>
      ) : null}

      <SubmitButton outcome={outcome} />
    </form>
  );
}

function OutcomeChoice({
  value,
  label,
  detail,
  checked,
  onSelect,
}: {
  value: DisputeOutcome;
  label: string;
  detail: string;
  checked: boolean;
  onSelect: (value: DisputeOutcome) => void;
}) {
  return (
    <label
      className={
        "border-border hover:bg-surface-muted flex cursor-pointer gap-2.5 rounded-lg border p-3 transition-colors " +
        (checked ? "border-accent bg-surface-muted" : "")
      }
    >
      <input
        type="radio"
        name="outcome"
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-0.5"
      />
      <span className="space-y-0.5">
        <span className="block text-sm font-medium">{label}</span>
        <span className="text-muted block text-xs">{detail}</span>
      </span>
    </label>
  );
}

function SubmitButton({ outcome }: { outcome: DisputeOutcome | null }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || outcome === null} aria-busy={pending}>
      {outcome === null ? "Pick an outcome" : `Decide: ${outcome}`}
    </Button>
  );
}
