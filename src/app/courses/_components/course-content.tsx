import Link from "next/link";
import { addLessonAction, addModuleAction, moduleCommandAction, renameModuleAction } from "@/app/actions/content";
import { Card } from "@/components/ui";
import type { CourseOutline } from "@/modules/content/service";
import { cn } from "@/lib/utils";
import { InlineForm } from "./forms";

/** Modules, topic headings and lessons, with the buttons to manage them. */
export function CourseContent({ courseId, outline }: { courseId: string; outline: CourseOutline }) {
  return (
    <section aria-labelledby="content" className="flex flex-col gap-4">
      <h2 id="content" className="text-xl font-semibold">
        Modules and lessons
      </h2>
      {outline.length === 0 && (
        <p className="text-muted-foreground">
          No modules yet. Add your first module below, for example &ldquo;Module 1: Safety&rdquo;.
        </p>
      )}
      <ol className="flex flex-col gap-4">
        {outline.map((mod, index) => (
          <li key={mod.id}>
            <ModuleCard courseId={courseId} mod={mod} isFirst={index === 0} isLast={index === outline.length - 1} />
          </li>
        ))}
      </ol>
      <Card>
        <InlineForm action={addModuleAction} hidden={{ courseId }} label="New module title" button="+ Add module" idPrefix="new-module" />
      </Card>
    </section>
  );
}

function CommandButton({
  hidden,
  command,
  label,
  srLabel,
  variant = "plain",
}: {
  hidden: Record<string, string>;
  command: string;
  label: string;
  srLabel?: string;
  variant?: "plain" | "primary";
}) {
  return (
    <form action={moduleCommandAction}>
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input type="hidden" name="command" value={command} />
      <button
        type="submit"
        aria-label={srLabel}
        className={cn(
          "min-h-11 min-w-11 rounded-lg border px-3 text-sm font-semibold",
          variant === "primary" ? "border-primary bg-primary text-primary-foreground" : "border-foreground/40 bg-background hover:bg-muted",
        )}
      >
        {label}
      </button>
    </form>
  );
}

function ModuleCard({
  courseId,
  mod,
  isFirst,
  isLast,
}: {
  courseId: string;
  mod: CourseOutline[number];
  isFirst: boolean;
  isLast: boolean;
}) {
  const hidden = { courseId, moduleId: mod.id };
  // Group lessons under topic headings: a new heading starts whenever the topic changes.
  const groups: { topic: string; lessons: typeof mod.lessons }[] = [];
  for (const lesson of mod.lessons) {
    const last = groups.at(-1);
    if (last && last.topic === lesson.topic) last.lessons.push(lesson);
    else groups.push({ topic: lesson.topic, lessons: [lesson] });
  }
  return (
    <div className="overflow-hidden rounded-xl border border-foreground/15">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-muted px-4 py-3">
        <h3 className="text-lg font-semibold">{mod.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-xs font-bold",
              mod.isPublished ? "bg-primary text-primary-foreground" : "border border-foreground/50",
            )}
          >
            {mod.isPublished ? "Published" : "Draft"}
          </span>
          {mod.isPublished ? (
            <CommandButton hidden={hidden} command="unpublish" label="Unpublish" srLabel={`Unpublish ${mod.title}`} />
          ) : (
            <CommandButton hidden={hidden} command="publish" label="Publish" srLabel={`Publish ${mod.title}`} variant="primary" />
          )}
          {!isFirst && <CommandButton hidden={hidden} command="up" label="↑" srLabel={`Move ${mod.title} up`} />}
          {!isLast && <CommandButton hidden={hidden} command="down" label="↓" srLabel={`Move ${mod.title} down`} />}
        </div>
      </div>
      <div className="flex flex-col gap-3 px-4 py-3">
        {mod.lessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">No lessons in this module yet.</p>
        ) : (
          groups.map((group, i) => (
            <div key={i} className="flex flex-col">
              {group.topic && <p className="mb-1 mt-2 text-xs font-bold uppercase text-muted-foreground">Topic: {group.topic}</p>}
              <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
                {group.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/courses/${courseId}/lessons/${lesson.id}`}
                      className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:bg-muted"
                    >
                      <span className="min-w-0 flex-1 font-medium">{lesson.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {lesson._count.files} {lesson._count.files === 1 ? "file" : "files"}
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-xs font-bold",
                          lesson.isPublished ? "bg-primary text-primary-foreground" : "border border-foreground/50",
                        )}
                      >
                        {lesson.isPublished ? "Published" : "Draft"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
        <InlineForm
          action={addLessonAction}
          hidden={hidden}
          label={`New lesson in ${mod.title}`}
          button="+ Add lesson"
          idPrefix={`lesson-${mod.id}`}
        />
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Rename{mod.lessons.length === 0 ? " or delete" : ""} this module</summary>
          <div className="flex flex-col gap-3 pt-2">
            <InlineForm
              action={renameModuleAction}
              hidden={hidden}
              label="Module title"
              button="Save title"
              defaultValue={mod.title}
              idPrefix={`rename-${mod.id}`}
            />
            {mod.lessons.length === 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <CommandButton hidden={hidden} command="delete" label="Delete module" srLabel={`Delete ${mod.title}`} />
                <span className="text-muted-foreground">Only empty modules can be deleted.</span>
              </div>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
