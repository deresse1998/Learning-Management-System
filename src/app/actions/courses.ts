"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/core/db";
import { requireInstructor } from "@/core/auth/current-user";
import { CourseStatus } from "@/generated/prisma/enums";
import { courseIdSchema, courseInputSchema } from "@/modules/courses/schema";
import { createCourse, NotAllowedError, setCourseStatus, updateCourse } from "@/modules/courses/service";

export type CourseFormState =
  | { errors?: Partial<Record<"code" | "title" | "term" | "description", string>>; message?: string; saved?: boolean }
  | undefined;

function readForm(formData: FormData) {
  return courseInputSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    title: String(formData.get("title") ?? ""),
    term: String(formData.get("term") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): CourseFormState {
  const errors: NonNullable<CourseFormState>["errors"] = {};
  for (const issue of issues) {
    const key = String(issue.path[0]) as keyof NonNullable<typeof errors>;
    errors[key] ??= issue.message;
  }
  return { errors };
}

export async function createCourseAction(_state: CourseFormState, formData: FormData): Promise<CourseFormState> {
  const viewer = await requireInstructor();
  const parsed = readForm(formData);
  if (!parsed.success) return fieldErrors(parsed.error.issues);
  const course = await createCourse(getDb(), viewer, parsed.data);
  revalidatePath("/dashboard");
  redirect(`/courses/${course.id}`);
}

export async function updateCourseAction(_state: CourseFormState, formData: FormData): Promise<CourseFormState> {
  const viewer = await requireInstructor();
  const courseId = courseIdSchema.safeParse(formData.get("courseId"));
  if (!courseId.success) return { message: "That course was not found." };
  const parsed = readForm(formData);
  if (!parsed.success) return fieldErrors(parsed.error.issues);
  try {
    await updateCourse(getDb(), viewer, courseId.data, parsed.data);
  } catch (error) {
    if (error instanceof NotAllowedError) return { message: error.message };
    throw error;
  }
  revalidatePath(`/courses/${courseId.data}`);
  return { saved: true };
}

const STATUS_BY_ACTION: Record<string, CourseStatus> = {
  publish: CourseStatus.PUBLISHED,
  unpublish: CourseStatus.DRAFT,
  archive: CourseStatus.ARCHIVED,
  restore: CourseStatus.DRAFT,
};

export async function changeCourseStatusAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = courseIdSchema.safeParse(formData.get("courseId"));
  const status = STATUS_BY_ACTION[String(formData.get("change"))];
  if (!courseId.success || !status) redirect("/courses");
  await setCourseStatus(getDb(), viewer, courseId.data, status);
  revalidatePath(`/courses/${courseId.data}`);
  revalidatePath("/dashboard");
  redirect(`/courses/${courseId.data}`);
}
