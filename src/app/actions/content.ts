"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/core/db";
import { requireInstructor } from "@/core/auth/current-user";
import {
  addLesson,
  addModule,
  attachFiles,
  deleteLesson,
  deleteModule,
  detachFile,
  moveLesson,
  moveModule,
  renameModule,
  setLessonPublished,
  setModulePublished,
  updateLesson,
} from "@/modules/content/service";
import { lessonInputSchema, moduleTitleSchema } from "@/modules/content/schema";
import { NotAllowedError } from "@/modules/courses/service";
import { deleteCourseFile } from "@/modules/files/service";
import { getStorageSettings } from "@/modules/files/settings";

export type FormMessage = { error?: string; ok?: boolean } | undefined;

const id = z.uuid();
const str = (formData: FormData, key: string) => String(formData.get(key) ?? "");

function refreshCourse(courseId: string) {
  revalidatePath(`/courses/${courseId}`);
}

async function guard(run: () => Promise<void>): Promise<FormMessage> {
  try {
    await run();
    return { ok: true };
  } catch (error) {
    if (error instanceof NotAllowedError) return { error: error.message };
    if (error instanceof z.ZodError) return { error: error.issues[0]?.message ?? "Check what you typed." };
    throw error;
  }
}

// ---- Modules ----

export async function addModuleAction(_s: FormMessage, formData: FormData): Promise<FormMessage> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const title = moduleTitleSchema.safeParse(str(formData, "title"));
  if (!title.success) return { error: title.error.issues[0].message };
  const result = await guard(async () => {
    await addModule(getDb(), viewer, courseId, title.data);
  });
  refreshCourse(courseId);
  return result;
}

export async function renameModuleAction(_s: FormMessage, formData: FormData): Promise<FormMessage> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const result = await guard(() => renameModule(getDb(), viewer, str(formData, "moduleId"), str(formData, "title")));
  refreshCourse(courseId);
  return result;
}

/** Publish / unpublish / move up / move down / delete, from small buttons. */
export async function moduleCommandAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const moduleId = str(formData, "moduleId");
  const db = getDb();
  switch (str(formData, "command")) {
    case "publish":
      await setModulePublished(db, viewer, moduleId, true);
      break;
    case "unpublish":
      await setModulePublished(db, viewer, moduleId, false);
      break;
    case "up":
    case "down":
      await moveModule(db, viewer, moduleId, str(formData, "command") as "up" | "down");
      break;
    case "delete":
      await deleteModule(db, viewer, moduleId);
      break;
  }
  refreshCourse(courseId);
}

// ---- Lessons ----

export async function addLessonAction(_s: FormMessage, formData: FormData): Promise<FormMessage> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  let lessonId = "";
  const result = await guard(async () => {
    const lesson = await addLesson(getDb(), viewer, str(formData, "moduleId"), str(formData, "title"), str(formData, "topic"));
    lessonId = lesson.id;
  });
  if (result?.error) return result;
  redirect(`/courses/${courseId}/lessons/${lessonId}`);
}

export async function saveLessonAction(_s: FormMessage, formData: FormData): Promise<FormMessage> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const lessonId = str(formData, "lessonId");
  const parsed = lessonInputSchema.safeParse({
    title: str(formData, "title"),
    topic: str(formData, "topic"),
    body: str(formData, "body"),
    moduleId: str(formData, "moduleId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await guard(() => updateLesson(getDb(), viewer, lessonId, parsed.data));
  refreshCourse(courseId);
  revalidatePath(`/courses/${courseId}/lessons/${lessonId}`);
  return result;
}

export async function lessonCommandAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const lessonId = str(formData, "lessonId");
  const db = getDb();
  const command = str(formData, "command");
  switch (command) {
    case "publish":
    case "unpublish":
      await setLessonPublished(db, viewer, lessonId, command === "publish");
      break;
    case "up":
    case "down":
      await moveLesson(db, viewer, lessonId, command);
      break;
    case "delete":
      await deleteLesson(db, viewer, lessonId);
      refreshCourse(courseId);
      redirect(`/courses/${courseId}`);
  }
  refreshCourse(courseId);
  revalidatePath(`/courses/${courseId}/lessons/${lessonId}`);
}

export async function attachFilesAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const lessonId = str(formData, "lessonId");
  await attachFiles(getDb(), viewer, lessonId, formData.getAll("fileId").map(String));
  revalidatePath(`/courses/${courseId}/lessons/${lessonId}`);
}

export async function detachFileAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  const lessonId = str(formData, "lessonId");
  await detachFile(getDb(), viewer, lessonId, str(formData, "fileId"));
  revalidatePath(`/courses/${courseId}/lessons/${lessonId}`);
}

// ---- Files ----

export async function deleteFileAction(formData: FormData): Promise<void> {
  const viewer = await requireInstructor();
  const courseId = id.parse(formData.get("courseId"));
  await deleteCourseFile(getDb(), viewer, getStorageSettings(), str(formData, "fileId"));
  refreshCourse(courseId);
}
