import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StudentShell } from "@/components/app-shell";
import { ButtonLink } from "@/components/ui";
import { requireInstructor } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { getLesson } from "@/modules/content/service";
import { LessonBody } from "../../../../_components/lesson-body";

export const metadata: Metadata = { title: "Lesson preview · Learning Management System" };

export default function PreviewPage({ params }: PageProps<"/courses/[courseId]/lessons/[lessonId]/preview">) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading lesson…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: PageProps<"/courses/[courseId]/lessons/[lessonId]/preview">["params"] }) {
  const { courseId, lessonId } = await params;
  const viewer = await requireInstructor();
  const lesson = await getLesson(getDb(), viewer, lessonId);
  if (!lesson || lesson.courseId !== courseId) notFound();
  return (
    <StudentShell viewer={viewer}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-sm">
        <span>
          <strong>Preview.</strong> This is how students will see the lesson.
        </span>
        <ButtonLink href={`/courses/${courseId}/lessons/${lessonId}`} variant="secondary">
          Back to editing
        </ButtonLink>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {lesson.course.code} · {lesson.module.title}
          {lesson.topic ? ` · Topic: ${lesson.topic}` : ""}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
      </div>
      <LessonBody body={lesson.body} files={lesson.files.map((f) => f.file)} />
    </StudentShell>
  );
}
