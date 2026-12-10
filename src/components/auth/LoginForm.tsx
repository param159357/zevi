"use client";

import Link from "next/link";

import { SubmitButton } from "@/components/auth/SubmitButton";
import { Alert } from "@/components/ui/Alert";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "./PasswordField";
import { logIn } from "@/lib/auth/actions";
import { useAuthForm } from "./useAuthForm";
import { AUTH_ROUTES } from "@/lib/constants/auth";

export function LoginForm({ next }: { next?: string }) {
  const { state, formAction, formRef, field } = useAuthForm(logIn);

  return (
    <form ref={formRef} action={formAction} onReset={(event) => event.preventDefault()} className="space-y-4" noValidate>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <TextField
        name="email"
        {...field("email")}
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        error={state.fieldErrors?.email}
      />

      <div className="space-y-1.5">
        <PasswordField
          name="password"
          {...field("password")}
          label="Password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />

        <Link
          href={AUTH_ROUTES.forgotPassword}
          className="text-muted hover:text-foreground inline-block text-xs underline underline-offset-4"
        >
          Forgot your password?
        </Link>
      </div>

      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
