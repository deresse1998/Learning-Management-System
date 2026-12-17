import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createCourseAction } from "@/app/actions/courses";
import { InstructorShell } from "@/components/app-shell";
import { requireInstructor } from "@/core/auth/current-user";
import { CourseForm } from "../course-form";

export const metadata: Metadata = { title: "New course · Learning Management System" };

export default function NewCoursePage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading…</p>}>
      <NewCourse />
    </Suspense>
  );
}

async function NewCourse() {
  const viewer = await requireInstructor();
  return (
    <InstructorShell viewer={viewer} current="courses">
      <p className="text-sm text-muted-foreground">
        <Link href="/courses" className="underline underline-offset-4">
          Courses
        </Link>{" "}
        / New course
      </p>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">New course</h1>
        <p className="text-muted-foreground">New courses start as a draft. Students cannot see a course until you publish it.</p>
      </div>
      <CourseForm action={createCourseAction} submitLabel="Create course" />
    </InstructorShell>
  );
}
