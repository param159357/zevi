"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { IDLE_FORM_STATE, type FormState } from "@/lib/auth/types";

/** Keep entries on a rejected submission and move focus to the first error. */
export function useAuthForm(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [state, formAction] = useActionState(action, IDLE_FORM_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (state.status === "error") {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
    }
  }, [state]);

  function field(name: string) {
    return {
      value: values[name] ?? "",
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        setValues((previous) => ({ ...previous, [name]: value }));
      },
    };
  }

  return { state, formAction, formRef, field };
}
