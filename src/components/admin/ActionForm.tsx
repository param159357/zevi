"use client";

import { useActionState, type ReactNode } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import type { ConsoleFormState } from "@/lib/admin/console-two-actions";

const IDLE: ConsoleFormState = { status: "idle", message: null };

type Action = (previous: ConsoleFormState, formData: FormData) => Promise<ConsoleFormState>;

/**
 * One console decision as a plain form: the fields are passed in, the action
 * is a Server Action that re-checks everything, and the result is a sentence.
 * Every decision needs a note or reason, so `noteName` adds that field.
 */
export function ActionForm({
  action,
  submitLabel,
  children,
  noteName = "note",
  noteLabel = "Note for the audit log",
  notePlaceholder,
  variant = "primary",
  className,
}: {
  action: Action;
  submitLabel: string;
  children?: ReactNode;
  noteName?: string | null;
  noteLabel?: string;
  notePlaceholder?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);

  return (
    <form action={formAction} className={className ?? "space-y-3"}>
      {children}

      {noteName ? (
        <label className="block space-y-1 text-sm">
          <span className="font-medium">{noteLabel}</span>
          <input
            name={noteName}
            required
            minLength={3}
            placeholder={notePlaceholder}
            className="bg-surface border-border-strong block w-full rounded-lg border px-3 py-2"
          />
        </label>
      ) : null}

      {state.message ? (
        <Alert tone={state.status === "error" ? "error" : "success"}>{state.message}</Alert>
      ) : null}

      <Button type="submit" variant={variant} disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {hint ? <span className="text-muted block text-xs">{hint}</span> : null}
      {children}
    </label>
  );
}

export const INPUT_CLASS = "bg-surface border-border-strong block w-full rounded-lg border px-3 py-2 text-sm";
