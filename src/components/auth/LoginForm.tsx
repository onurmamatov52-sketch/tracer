"use client"

import { useActionState } from "react";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { loginAction } from "@/lib/auth/actions";
import { emptyAuthFormState } from "@/lib/auth/state";

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, emptyAuthFormState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={state.values?.email ?? ""}
          placeholder="siz@example.com"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="password">
          Parol
        </label>
        <input
          id="password"
          name="password"
          type="password"
          placeholder="********"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <AuthSubmitButton label="Kirish" pendingLabel="Tekshirilmoqda..." />
    </form>
  );
}
