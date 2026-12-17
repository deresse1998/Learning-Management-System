import type { PrismaClient } from "@/generated/prisma/client";
import type { Viewer } from "@/core/auth/sessions";
import { getCourseForTeacher, NotAllowedError } from "@/modules/courses/service";
import { idSchema, lessonInputSchema, moduleTitleSchema, type LessonInput } from "./schema";

/**
 * Course content: modules, and the lessons inside them. Every function first
 * checks that the viewer may manage the course (which also limits it to the
 * viewer's organization), then works only inside that course.
 */

async function requireCourse(db: PrismaClient, viewer: Viewer, courseId: string) {
  const course = await getCourseForTeacher(db, viewer, courseId);
  if (!course) throw new NotAllowedError("That course was not found.");
  return course;
}

async function requireModule(db: PrismaClient, viewer: Viewer, moduleId: string) {
  if (!idSchema.safeParse(moduleId).success) throw new NotAllowedError("That module was not found.");
  const mod = await db.courseModule.findFirst({
    where: { id: moduleId, organizationId: viewer.organizationId },
    select: { id: true, courseId: true, position: true, title: true },
  });
  if (!mod) throw new NotAllowedError("That module was not found.");
  await requireCourse(db, viewer, mod.courseId);
  return mod;
}

async function requireLesson(db: PrismaClient, viewer: Viewer, lessonId: string) {
  if (!idSchema.safeParse(lessonId).success) throw new NotAllowedError("That lesson was not found.");
  const lesson = await db.lesson.findFirst({
    where: { id: lessonId, organizationId: viewer.organizationId },
    select: { id: true, courseId: true, moduleId: true, position: true },
  });
  if (!lesson) throw new NotAllowedError("That lesson was not found.");
  await requireCourse(db, viewer, lesson.courseId);
  return lesson;
}

/** The course's modules and lessons, in order, for the course page. */
export async function getCourseOutline(db: PrismaClient, viewer: Viewer, courseId: string) {
  await requireCourse(db, viewer, courseId);
  return db.courseModule.findMany({
    where: { courseId, organizationId: viewer.organizationId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      title: true,
      isPublished: true,
      lessons: {
        orderBy: { position: "asc" },
        select: { id: true, title: true, topic: true, isPublished: true, _count: { select: { files: true } } },
      },
    },
  });
}

export type CourseOutline = Awaited<ReturnType<typeof getCourseOutline>>;

export async function addModule(db: PrismaClient, viewer: Viewer, courseId: string, title: string) {
  await requireCourse(db, viewer, courseId);
  const clean = moduleTitleSchema.parse(title);
  const last = await db.courseModule.aggregate({ where: { courseId }, _max: { position: true } });
  return db.courseModule.create({
    data: { organizationId: viewer.organizationId, courseId, title: clean, position: (last._max.position ?? 0) + 1 },
    select: { id: true },
  });
}

export async function renameModule(db: PrismaClient, viewer: Viewer, moduleId: string, title: string) {
  const mod = await requireModule(db, viewer, moduleId);
  await db.courseModule.update({ where: { id: mod.id }, data: { title: moduleTitleSchema.parse(title) } });
}

export async function setModulePublished(db: PrismaClient, viewer: Viewer, moduleId: string, isPublished: boolean) {
  const mod = await requireModule(db, viewer, moduleId);
  await db.courseModule.update({ where: { id: mod.id }, data: { isPublished } });
}

/** Only an empty module can be deleted, so no lesson is ever lost by accident. */
export async function deleteModule(db: PrismaClient, viewer: Viewer, moduleId: string) {
  const mod = await requireModule(db, viewer, moduleId);
  const lessons = await db.lesson.count({ where: { moduleId: mod.id } });
  if (lessons > 0) throw new NotAllowedError("Move or delete this module's lessons first.");
  await db.courseModule.delete({ where: { id: mod.id } });
}

/** Swaps a module with its neighbour above or below. */
export async function moveModule(db: PrismaClient, viewer: Viewer, moduleId: string, direction: "up" | "down") {
  const mod = await requireModule(db, viewer, moduleId);
  const neighbour = await db.courseModule.findFirst({
    where: { courseId: mod.courseId, position: direction === "up" ? { lt: mod.position } : { gt: mod.position } },
    orderBy: { position: direction === "up" ? "desc" : "asc" },
    select: { id: true, position: true },
  });
  if (!neighbour) return;
  await db.$transaction([
    db.courseModule.update({ where: { id: mod.id }, data: { position: neighbour.position } }),
    db.courseModule.update({ where: { id: neighbour.id }, data: { position: mod.position } }),
  ]);
}

export async function addLesson(db: PrismaClient, viewer: Viewer, moduleId: string, title: string, topic = "") {
  const mod = await requireModule(db, viewer, moduleId);
  const data = lessonInputSchema.parse({ title, topic, body: "", moduleId: mod.id });
  const last = await db.lesson.aggregate({ where: { moduleId: mod.id }, _max: { position: true } });
  return db.lesson.create({
    data: {
      organizationId: viewer.organizationId,
      courseId: mod.courseId,
      moduleId: mod.id,
      title: data.title,
      topic: data.topic,
      position: (last._max.position ?? 0) + 1,
    },
    select: { id: true },
  });
}

/** One lesson with its files, for the lesson editor and the preview. */
export async function getLesson(db: PrismaClient, viewer: Viewer, lessonId: string) {
  try {
    await requireLesson(db, viewer, lessonId);
  } catch (error) {
    if (error instanceof NotAllowedError) return null;
    throw error;
  }
  return db.lesson.findUniqueOrThrow({
    where: { id: lessonId },
    select: {
      id: true,
      courseId: true,
      moduleId: true,
      title: true,
      topic: true,
      body: true,
      isPublished: true,
      updatedAt: true,
      module: { select: { title: true, isPublished: true } },
      course: { select: { code: true, title: true, status: true } },
      files: {
        orderBy: { position: "asc" },
        select: { file: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } } },
      },
    },
  });
}

export async function updateLesson(db: PrismaClient, viewer: Viewer, lessonId: string, input: LessonInput) {
  const lesson = await requireLesson(db, viewer, lessonId);
  const data = lessonInputSchema.parse(input);
  let position: number | undefined;
  if (data.moduleId !== lesson.moduleId) {
    const target = await requireModule(db, viewer, data.moduleId);
    if (target.courseId !== lesson.courseId) throw new NotAllowedError("A lesson can only move within its course.");
    const last = await db.lesson.aggregate({ where: { moduleId: target.id }, _max: { position: true } });
    position = (last._max.position ?? 0) + 1;
  }
  await db.lesson.update({
    where: { id: lesson.id },
    data: { title: data.title, topic: data.topic, body: data.body, moduleId: data.moduleId, ...(position ? { position } : {}) },
  });
}

export async function setLessonPublished(db: PrismaClient, viewer: Viewer, lessonId: string, isPublished: boolean) {
  const lesson = await requireLesson(db, viewer, lessonId);
  await db.lesson.update({ where: { id: lesson.id }, data: { isPublished } });
}

export async function moveLesson(db: PrismaClient, viewer: Viewer, lessonId: string, direction: "up" | "down") {
  const lesson = await requireLesson(db, viewer, lessonId);
  const neighbour = await db.lesson.findFirst({
    where: { moduleId: lesson.moduleId, position: direction === "up" ? { lt: lesson.position } : { gt: lesson.position } },
    orderBy: { position: direction === "up" ? "desc" : "asc" },
    select: { id: true, position: true },
  });
  if (!neighbour) return;
  await db.$transaction([
    db.lesson.update({ where: { id: lesson.id }, data: { position: neighbour.position } }),
    db.lesson.update({ where: { id: neighbour.id }, data: { position: lesson.position } }),
  ]);
}

/** Deletes the lesson page. Its files stay in the course file library. */
export async function deleteLesson(db: PrismaClient, viewer: Viewer, lessonId: string) {
  const lesson = await requireLesson(db, viewer, lessonId);
  await db.lesson.delete({ where: { id: lesson.id } });
  return { courseId: lesson.courseId };
}

/** Adds course files to a lesson, after any it already has. */
export async function attachFiles(db: PrismaClient, viewer: Viewer, lessonId: string, fileIds: string[]) {
  const lesson = await requireLesson(db, viewer, lessonId);
  const ids = fileIds.filter((id) => idSchema.safeParse(id).success);
  if (ids.length === 0) return;
  const files = await db.courseFile.findMany({
    where: { id: { in: ids }, courseId: lesson.courseId, organizationId: viewer.organizationId },
    select: { id: true },
  });
  const last = await db.lessonFile.aggregate({ where: { lessonId: lesson.id }, _max: { position: true } });
  let position = last._max.position ?? 0;
  await db.lessonFile.createMany({
    data: files.map((f) => ({
      organizationId: viewer.organizationId,
      courseId: lesson.courseId,
      lessonId: lesson.id,
      fileId: f.id,
      position: ++position,
    })),
    skipDuplicates: true,
  });
}

export async function detachFile(db: PrismaClient, viewer: Viewer, lessonId: string, fileId: string) {
  const lesson = await requireLesson(db, viewer, lessonId);
  if (!idSchema.safeParse(fileId).success) return;
  await db.lessonFile.deleteMany({ where: { lessonId: lesson.id, fileId } });
}
