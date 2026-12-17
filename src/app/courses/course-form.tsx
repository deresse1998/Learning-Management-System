"use client";

import { useActionState } from "react";
import type { CourseFormState } from "@/app/actions/courses";
import { Button, Field, inputClass } from "@/components/ui";

interface Values {
  code: string;
  title: string;
  term: string;
  description: string;
}

export function CourseForm({
  action,
  courseId,
  initial,
  submitLabel,
}: {
  action: (state: CourseFormState, formData: FormData) => Promise<CourseFormState>;
  courseId?: string;
  initial?: Values;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state?.errors ?? {};
  const described = (name: keyof Values) => (errors[name] ? `${name}-error` : undefined);
  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-5" noValidate>
      {courseId && <input type="hidden" name="courseId" value={courseId} />}
      {state?.message && (
        <p role="alert" className="rounded-lg border border-danger p-3 text-sm font-medium text-danger">
          {state.message}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
        <Field id="code" label="Course code" error={errors.code}>
          <input id="code" name="code" required maxLength={30} defaultValue={initial?.code} aria-invalid={!!errors.code} aria-describedby={described("code")} className={inputClass} />
        </Field>
        <Field id="title" label="Course title" error={errors.title}>
          <input id="title" name="title" required maxLength={150} defaultValue={initial?.title} aria-invalid={!!errors.title} aria-describedby={described("title")} className={inputClass} />
        </Field>
      </div>
      <Field id="term" label="Term (optional)" hint="For example Spring 2027." error={errors.term}>
        <input id="term" name="term" maxLength={50} defaultValue={initial?.term} aria-invalid={!!errors.term} aria-describedby={["term-hint", described("term")].filter(Boolean).join(" ")} className={inputClass} />
      </Field>
      <Field id="description" label="Description (optional)" hint="Students see this on the course page." error={errors.description}>
        <textarea id="description" name="description" rows={5} maxLength={5000} defaultValue={initial?.description} aria-invalid={!!errors.description} aria-describedby={["description-hint", described("description")].filter(Boolean).join(" ")} className={`${inputClass} py-2`} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {state?.saved && !pending ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}
