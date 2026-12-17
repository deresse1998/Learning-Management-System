import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { attachFilesAction, detachFileAction, lessonCommandAction } from "@/app/actions/content";
import { InstructorShell } from "@/components/app-shell";
import { Button, ButtonLink, Card } from "@/components/ui";
import { requireInstructor } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { getCourseOutline, getLesson } from "@/modules/content/service";
import { ACCEPTED_EXTENSIONS, fileTypeForMime, formatBytes } from "@/modules/files/file-types";
import { listCourseFiles } from "@/modules/files/service";
import { getStorageSettings } from "@/modules/files/settings";
import { FileBadge } from "../../../_components/file-badge";
import { FileUploader } from "../../../_components/file-uploader";
import { LessonForm } from "../../../_components/lesson-form";

export const metadata: Metadata = { title: "Edit lesson · Learning Management System" };

type Params = PageProps<"/courses/[courseId]/lessons/[lessonId]">["params"];

export default function LessonPage({ params }: PageProps<"/courses/[courseId]/lessons/[lessonId]">) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading lesson…</p>}>
      <LessonEditor params={params} />
    </Suspense>
  );
}

async function LessonEditor({ params }: { params: Params }) {
  const { courseId, lessonId } = await params;
  const viewer = await requireInstructor();
  const db = getDb();
  const lesson = await getLesson(db, viewer, lessonId);
  if (!lesson || lesson.courseId !== courseId) notFound();
  const [outline, files] = await Promise.all([getCourseOutline(db, viewer, courseId), listCourseFiles(db, viewer, courseId)]);
  const attachedIds = new Set(lesson.files.map((f) => f.file.id));
  const available = files.filter((f) => !attachedIds.has(f.id));
  const topics = [...new Set(outline.flatMap((m) => m.lessons.map((l) => l.topic)).filter(Boolean))];
  const maxMb = Math.round(getStorageSettings().maxBytes / 1048576);

  return (
    <InstructorShell viewer={viewer} current="courses">
      <p className="text-sm text-muted-foreground">
        <Link href="/courses" className="underline underline-offset-4">
          Courses
        </Link>{" "}
        /{" "}
        <Link href={`/courses/${courseId}`} className="underline underline-offset-4">
          {lesson.course.code}
        </Link>{" "}
        / {lesson.module.title}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className={lesson.isPublished ? "w-fit rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground" : "w-fit rounded-md border border-foreground/50 px-2 py-0.5 text-xs font-bold"}>
            {lesson.isPublished ? "Published" : "Draft"}
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/courses/${courseId}/lessons/${lessonId}/preview`} variant="secondary">
            Preview as student
          </ButtonLink>
          <form action={lessonCommandAction}>
            <input type="hidden" name="courseId" value={courseId} />
            <input type="hidden" name="lessonId" value={lessonId} />
            <input type="hidden" name="command" value={lesson.isPublished ? "unpublish" : "publish"} />
            <Button type="submit" variant={lesson.isPublished ? "secondary" : "primary"}>
              {lesson.isPublished ? "Unpublish" : "Publish lesson"}
            </Button>
          </form>
        </div>
      </div>
      {lesson.isPublished && (!lesson.module.isPublished || lesson.course.status !== "PUBLISHED") && (
        <Card className="text-sm">
          Students will see this lesson only when its module and the course are published too.
          {!lesson.module.isPublished && " The module is still a draft."}
          {lesson.course.status !== "PUBLISHED" && " The course is not published."}
        </Card>
      )}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <LessonForm
          courseId={courseId}
          lesson={{ id: lesson.id, title: lesson.title, topic: lesson.topic, body: lesson.body, moduleId: lesson.moduleId }}
          modules={outline.map((m) => ({ id: m.id, title: m.title }))}
          topics={topics}
        />

        <section aria-labelledby="materials" className="flex flex-col gap-4">
          <h2 id="materials" className="text-xl font-semibold">
            Files in this lesson
          </h2>
          {lesson.files.length === 0 ? (
            <p className="text-muted-foreground">No files yet. Upload new ones or pick from the course files.</p>
          ) : (
            <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/15">
              {lesson.files.map(({ file }) => {
                const type = fileTypeForMime(file.mimeType);
                return (
                  <li key={file.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <FileBadge label={type.label} kind={type.kind} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="break-words font-medium">{file.originalName}</span>
                      <span className="text-sm text-muted-foreground">{formatBytes(Number(file.sizeBytes))}</span>
                    </span>
                    <form action={detachFileAction}>
                      <input type="hidden" name="courseId" value={courseId} />
                      <input type="hidden" name="lessonId" value={lessonId} />
                      <input type="hidden" name="fileId" value={file.id} />
                      <button type="submit" aria-label={`Remove ${file.originalName} from this lesson`} className="min-h-11 rounded-lg border border-foreground/40 px-3 text-sm font-semibold hover:bg-muted">
                        Remove
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
          <FileUploader courseId={courseId} attachTo={lessonId} maxMb={maxMb} accept={ACCEPTED_EXTENSIONS.join(",")} label="Drop new files here" />
          {available.length > 0 && (
            <form action={attachFilesAction} className="flex flex-col gap-2 rounded-xl border border-foreground/15 p-4">
              <input type="hidden" name="courseId" value={courseId} />
              <input type="hidden" name="lessonId" value={lessonId} />
              <fieldset className="flex flex-col gap-1">
                <legend className="mb-1 font-semibold">Pick from course files</legend>
                {available.map((f) => (
                  <label key={f.id} className="flex min-h-11 items-center gap-3">
                    <input type="checkbox" name="fileId" value={f.id} className="size-5" />
                    <span className="break-words">{f.originalName}</span>
                  </label>
                ))}
              </fieldset>
              <Button type="submit" variant="secondary">
                Add selected files
              </Button>
            </form>
          )}
        </section>
      </div>

      <details className="rounded-xl border border-foreground/15 p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Delete this lesson</summary>
        <div className="flex flex-col items-start gap-3 pt-2">
          <p className="text-muted-foreground">The lesson page is removed. Its files stay in the course files.</p>
          <form action={lessonCommandAction}>
            <input type="hidden" name="courseId" value={courseId} />
            <input type="hidden" name="lessonId" value={lessonId} />
            <input type="hidden" name="command" value="delete" />
            <Button type="submit" variant="danger">
              Delete lesson
            </Button>
          </form>
        </div>
      </details>
    </InstructorShell>
  );
}
