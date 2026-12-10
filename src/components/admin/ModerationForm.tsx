"use client";

import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { MODERATION_REASON_LABELS, type CategoryOption } from "@/lib/admin/labels";
import { reviewModeration, type ModerationFormState } from "@/lib/admin/moderation-actions";

const IDLE: ModerationFormState = { status: "idle", message: null };

/**
 * Approve or reject one held job. Approving an "Other" post needs a
 * category; rejecting needs a spec §13 reason. Both need a note, because the
 * audit log has nowhere else to get one.
 */
export function ModerationForm({
  moderationId,
  needsCategory,
  currentCategoryId,
  categories,
}: {
  moderationId: string;
  needsCategory: boolean;
  currentCategoryId: string | null;
  categories: CategoryOption[];
}) {
  const [state, formAction, pending] = useActionState(reviewModeration, IDLE);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");

  if (state.status === "done") {
    return <Alert tone="success">{state.message}</Alert>;
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="moderationId" value={moderationId} />
      <input type="hidden" name="decision" value={decision} />

      <div className="project-filters" role="group" aria-label="Decision">
        <button type="button" aria-pressed={decision === "approve"} onClick={() => setDecision("approve")}>
          Approve
        </button>
        <button type="button" aria-pressed={decision === "reject"} onClick={() => setDecision("reject")}>
          Reject
        </button>
      </div>

      {decision === "approve" && (needsCategory || !currentCategoryId) ? (
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Category</span>
          <select
            name="categoryId"
            required
            defaultValue={currentCategoryId ?? ""}
            className="bg-surface border-border-strong block w-full rounded-lg border px-3 py-2"
          >
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {decision === "reject" ? (
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Reason</span>
          <select
            name="reason"
            required
            defaultValue=""
            className="bg-surface border-border-strong block w-full rounded-lg border px-3 py-2"
          >
            <option value="" disabled>
              Choose a reason
            </option>
            {Object.entries(MODERATION_REASON_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="block space-y-1 text-sm">
        <span className="font-medium">Note for the audit log</span>
        <textarea
          name="note"
          required
          minLength={3}
          rows={2}
          placeholder={decision === "approve" ? "e.g. Brief is clear, client verified" : "e.g. Asks for a college assignment"}
          className="bg-surface border-border-strong block w-full rounded-lg border px-3 py-2"
        />
      </label>

      {state.status === "error" && state.message ? <Alert tone="error">{state.message}</Alert> : null}

      <Button type="submit" disabled={pending} variant={decision === "approve" ? "primary" : "secondary"}>
        {pending ? "Saving…" : decision === "approve" ? "Approve and publish" : "Reject job"}
      </Button>
    </form>
  );
}
