"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { Button, Card, Field, inputClass } from "@/components/ui";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <Card>
      <form action={action} className="flex flex-col gap-4" noValidate>
        {state?.error && (
          <p role="alert" className="rounded-lg border border-danger p-3 text-sm font-medium text-danger">
            {state.error}
          </p>
        )}
        <Field id="email" label="Email">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={state?.email}
            className={inputClass}
          />
        </Field>
        <Field id="password" label="Password">
          <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Card>
  );
}
