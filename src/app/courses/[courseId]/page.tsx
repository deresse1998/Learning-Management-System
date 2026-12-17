import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { changeCourseStatusAction, updateCourseAction } from "@/app/actions/courses";
import { InstructorShell } from "@/components/app-shell";
import { Button, Card, StatusBadge } from "@/components/ui";
import { requireInstructor } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { getCourseOutline } from "@/modules/content/service";
import { getCourseForTeacher } from "@/modules/courses/service";
import { listCourseFiles } from "@/modules/files/service";
import { getStorageSettings } from "@/modules/files/settings";
import { CourseContent } from "../_components/course-content";
import { FilesPanel } from "../_components/files-panel";
import { CourseForm } from "../course-form";

export const metadata: Metadata = { title: "Course · Learning Management System" };

export default function CoursePage({ params }: PageProps<"/courses/[courseId]">) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading course…</p>}>
      <CourseDetail params={params} />
    </Suspense>
  );
}

async function CourseDetail({ params }: { params: PageProps<"/courses/[courseId]">["params"] }) {
  const { courseId } = await params;
  const viewer = await requireInstructor();
  const course = await getCourseForTeacher(getDb(), viewer, courseId);
  if (!course) notFound();
  const [outline, files] = await Promise.all([
    getCourseOutline(getDb(), viewer, course.id),
    listCourseFiles(getDb(), viewer, course.id),
  ]);
  const maxMb = Math.round(getStorageSettings().maxBytes / 1048576);

  return (
    <InstructorShell viewer={viewer} current="courses">
      <p className="text-sm text-muted-foreground">
        <Link href="/courses" className="underline underline-offset-4">
          Courses
        </Link>{" "}
        / {course.code}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold">{course.code}</span>
            <StatusBadge status={course.status} />
            {course.term && <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold">{course.term}</span>}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{course.title}</h1>
        </div>
        <StatusButtons courseId={course.id} status={course.status} />
      </div>

      <Card className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{statusHeadline(course.status)}</h2>
        <p className="text-muted-foreground">{statusExplanation(course.status)}</p>
      </Card>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <CourseContent courseId={course.id} outline={outline} />
        <FilesPanel courseId={course.id} files={files} maxMb={maxMb} />
      </div>

      <section aria-labelledby="details" className="flex flex-col gap-4">
        <h2 id="details" className="text-xl font-semibold">
          Course details
        </h2>
        <CourseForm
          action={updateCourseAction}
          courseId={course.id}
          initial={{ code: course.code, title: course.title, term: course.term, description: course.description }}
          submitLabel="Save changes"
        />
      </section>
    </InstructorShell>
  );
}

function statusHeadline(status: string) {
  if (status === "PUBLISHED") return "Published";
  if (status === "ARCHIVED") return "Archived";
  return "Draft";
}

function statusExplanation(status: string) {
  if (status === "PUBLISHED") return "Enrolled students can see this course.";
  if (status === "ARCHIVED") return "Hidden from students and moved to the Archived list. Nothing was deleted; restore it any time.";
  return "Only you can see this course. Publish it when it is ready for students.";
}

function StatusButtons({ courseId, status }: { courseId: string; status: string }) {
  const buttons =
    status === "PUBLISHED"
      ? [
          { change: "unpublish", label: "Move back to draft", variant: "secondary" as const },
          { change: "archive", label: "Archive", variant: "danger" as const },
        ]
      : status === "ARCHIVED"
        ? [{ change: "restore", label: "Restore as draft", variant: "primary" as const }]
        : [
            { change: "publish", label: "Publish course", variant: "primary" as const },
            { change: "archive", label: "Archive", variant: "danger" as const },
          ];
  return (
    <div className="flex flex-wrap gap-2">
      {buttons.map((b) => (
        <form key={b.change} action={changeCourseStatusAction}>
          <input type="hidden" name="courseId" value={courseId} />
          <input type="hidden" name="change" value={b.change} />
          <Button type="submit" variant={b.variant}>
            {b.label}
          </Button>
        </form>
      ))}
    </div>
  );
}
