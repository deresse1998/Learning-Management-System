import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InstructorShell } from "@/components/app-shell";
import { ButtonLink, StatusBadge } from "@/components/ui";
import { requireInstructor } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { listMyCourses, type CourseSummary } from "@/modules/courses/service";

export const metadata: Metadata = { title: "Courses · Learning Management System" };

export default function CoursesPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading courses…</p>}>
      <Courses />
    </Suspense>
  );
}

async function Courses() {
  const viewer = await requireInstructor();
  const [active, archived] = await Promise.all([
    listMyCourses(getDb(), viewer),
    listMyCourses(getDb(), viewer, { archived: true }),
  ]);
  return (
    <InstructorShell viewer={viewer} current="courses">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Courses</h1>
        <ButtonLink href="/courses/new">+ New course</ButtonLink>
      </div>
      <CourseTable heading="Current courses" courses={active} empty="No current courses. Create one to get started." />
      {archived.length > 0 && <CourseTable heading="Archived" courses={archived} empty="" />}
    </InstructorShell>
  );
}

function CourseTable({ heading, courses, empty }: { heading: string; courses: CourseSummary[]; empty: string }) {
  const id = heading.toLowerCase().replace(/\W+/g, "-");
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-xl font-semibold">
        {heading}
      </h2>
      {courses.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/15">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/courses/${course.id}`}
                className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted"
              >
                <span className="w-24 shrink-0 text-sm font-bold">{course.code}</span>
                <span className="min-w-0 flex-1 font-medium">{course.title}</span>
                <span className="text-sm text-muted-foreground">{course.term}</span>
                <StatusBadge status={course.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
