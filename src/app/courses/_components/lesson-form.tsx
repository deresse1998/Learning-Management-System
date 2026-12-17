"use client";

import { useActionState } from "react";
import { saveLessonAction } from "@/app/actions/content";
import { Button, Field, inputClass } from "@/components/ui";

export function LessonForm({
  courseId,
  lesson,
  modules,
  topics,
}: {
  courseId: string;
  lesson: { id: string; title: string; topic: string; body: string; moduleId: string };
  modules: { id: string; title: string }[];
  topics: string[];
}) {
  const [state, action, pending] = useActionState(saveLessonAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="lessonId" value={lesson.id} />
      {state?.error && (
        <p role="alert" className="rounded-lg border border-danger p-3 text-sm font-medium text-danger">
          {state.error}
        </p>
      )}
      <Field id="title" label="Lesson title">
        <input id="title" name="title" required maxLength={150} defaultValue={lesson.title} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="moduleId" label="Module">
          <select id="moduleId" name="moduleId" defaultValue={lesson.moduleId} className={inputClass}>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </Field>
        <Field id="topic" label="Topic heading (optional)" hint="Lessons with the same topic are grouped under it.">
          <input id="topic" name="topic" list="topic-list" maxLength={150} defaultValue={lesson.topic} aria-describedby="topic-hint" className={inputClass} />
          <datalist id="topic-list">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field id="body" label="What students read on this page" hint="Plain text. Leave a blank line between paragraphs.">
        <textarea id="body" name="body" rows={12} maxLength={50000} defaultValue={lesson.body} aria-describedby="body-hint" className={`${inputClass} py-2 leading-relaxed`} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save lesson"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {state?.ok && !pending ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}
