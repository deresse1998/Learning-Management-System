"use client";

import { useActionState } from "react";
import type { FormMessage } from "@/app/actions/content";
import { Button, inputClass } from "@/components/ui";

type Action = (state: FormMessage, formData: FormData) => Promise<FormMessage>;

/** A one-line form (for example "+ Add module"): a text box and a button. */
export function InlineForm({
  action,
  hidden,
  label,
  name = "title",
  button,
  defaultValue,
  idPrefix,
}: {
  action: Action;
  hidden: Record<string, string>;
  label: string;
  name?: string;
  button: string;
  defaultValue?: string;
  idPrefix: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const inputId = `${idPrefix}-${name}`;
  return (
    <form action={formAction} className="flex flex-col gap-1.5">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor={inputId} className="text-sm font-semibold">
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={inputId}
          name={name}
          required
          maxLength={150}
          defaultValue={defaultValue}
          aria-invalid={!!state?.error}
          aria-describedby={state?.error ? `${inputId}-error` : undefined}
          className={`${inputClass} min-w-0 flex-1 basis-56`}
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {button}
        </Button>
      </div>
      {state?.error && (
        <p id={`${inputId}-error`} className="text-sm font-medium text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
