"use client"

import { useActionState } from "react";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { registerAction } from "@/lib/auth/actions";
import { emptyAuthFormState } from "@/lib/auth/state";

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, emptyAuthFormState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="name">
          Ism
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={state.values?.name ?? ""}
          placeholder="Aziza"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="register-email">
          Email
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          defaultValue={state.values?.email ?? ""}
          placeholder="siz@example.com"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="register-password">
          Parol
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          placeholder="Kamida 6 belgi"
          className="w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      {state.success ? (
        <p className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary">
          {state.success}
        </p>
      ) : null}

      <AuthSubmitButton label="Hisob yaratish" pendingLabel="Yaratilmoqda..." />
    </form>
  );
}
