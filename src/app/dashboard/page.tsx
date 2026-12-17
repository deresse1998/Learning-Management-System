import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InstructorShell } from "@/components/app-shell";
import { ButtonLink, Card, StatusBadge } from "@/components/ui";
import { requireInstructor } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { listMyCourses } from "@/modules/courses/service";

export const metadata: Metadata = { title: "Dashboard · Learning Management System" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading your dashboard…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const viewer = await requireInstructor();
  const courses = await listMyCourses(getDb(), viewer);
  const today = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  return (
    <InstructorShell viewer={viewer} current="dashboard">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{today}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {viewer.firstName ? `Welcome, ${viewer.firstName}` : "Welcome"}
          </h1>
        </div>
        <ButtonLink href="/courses/new">+ New course</ButtonLink>
      </div>

      <section aria-labelledby="my-courses" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="my-courses" className="text-xl font-semibold">
            My courses
          </h2>
          <Link href="/courses" className="text-sm underline underline-offset-4">
            All courses
          </Link>
        </div>
        {courses.length === 0 ? (
          <Card className="flex flex-col items-start gap-3">
            <h3 className="text-lg font-semibold">You have no courses yet</h3>
            <p className="text-muted-foreground">
              Create your first course. You can add modules, lessons and files to it in the next build step.
            </p>
            <ButtonLink href="/courses/new">Create a course</ButtonLink>
          </Card>
        ) : (
          <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
            {courses.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/courses/${course.id}`}
                  className="flex h-full flex-col gap-2 rounded-xl border border-foreground/15 bg-card p-5 hover:border-foreground/50"
                >
                  <span className="flex justify-between gap-2">
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold">{course.code}</span>
                    <StatusBadge status={course.status} />
                  </span>
                  <span className="text-lg font-semibold leading-snug">{course.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {[course.term, `${course.studentCount} ${course.studentCount === 1 ? "student" : "students"}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </InstructorShell>
  );
}
