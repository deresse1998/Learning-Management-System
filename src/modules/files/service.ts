import type { Readable } from "node:stream";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Viewer } from "@/core/auth/sessions";
import { getCourseForTeacher, NotAllowedError } from "@/modules/courses/service";
import { cleanFileName, extensionOf, fileTypeFor } from "./file-types";
import { makeStorageKey, openStored, removeStored, writeStream } from "./storage";

/**
 * The course file library. Files live on the server's disk; these functions
 * decide who may add, open or remove them. Every lookup is limited to the
 * viewer's organization and to a course the viewer may manage.
 */
export interface StorageSettings {
  uploadDir: string;
  maxBytes: number;
}

export class UnsupportedFileError extends Error {
  constructor() {
    super("That kind of file cannot be uploaded. Use PDF, Word, PowerPoint, Excel, CSV, text, images, video or audio.");
    this.name = "UnsupportedFileError";
  }
}

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireCourse(db: PrismaClient, viewer: Viewer, courseId: string) {
  const course = await getCourseForTeacher(db, viewer, courseId);
  if (!course) throw new NotAllowedError("That course was not found.");
  return course;
}

export async function uploadCourseFile(
  db: PrismaClient,
  viewer: Viewer,
  storage: StorageSettings,
  courseId: string,
  upload: { fileName: string; body: Readable },
) {
  await requireCourse(db, viewer, courseId);
  const originalName = cleanFileName(upload.fileName);
  const type = fileTypeFor(originalName);
  if (!type) throw new UnsupportedFileError();
  const storageKey = makeStorageKey(viewer.organizationId, courseId, extensionOf(originalName));
  const size = await writeStream(storage.uploadDir, storageKey, upload.body, storage.maxBytes);
  try {
    return await db.courseFile.create({
      data: {
        organizationId: viewer.organizationId,
        courseId,
        originalName,
        storageKey,
        mimeType: type.mime,
        sizeBytes: BigInt(size),
        uploadedById: viewer.userId,
      },
      select: { id: true, originalName: true },
    });
  } catch (error) {
    await removeStored(storage.uploadDir, storageKey);
    throw error;
  }
}

export async function listCourseFiles(db: PrismaClient, viewer: Viewer, courseId: string) {
  await requireCourse(db, viewer, courseId);
  const files = await db.courseFile.findMany({
    where: { courseId, organizationId: viewer.organizationId },
    orderBy: { createdAt: "desc" },
    select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true, _count: { select: { lessons: true } } },
  });
  return files.map(({ _count, sizeBytes, ...f }) => ({ ...f, size: Number(sizeBytes), lessonCount: _count.lessons }));
}

export type CourseFileSummary = Awaited<ReturnType<typeof listCourseFiles>>[number];

/**
 * Finds a file the viewer may open, or null. In this build step only the
 * course's instructors (and organization admins) may open files; students
 * get access to files in published lessons in build step 3.
 */
export async function findFileForViewer(db: PrismaClient, viewer: Viewer, fileId: string) {
  if (!idPattern.test(fileId)) return null;
  const file = await db.courseFile.findFirst({
    where: { id: fileId, organizationId: viewer.organizationId },
    select: { id: true, courseId: true, originalName: true, mimeType: true, storageKey: true },
  });
  if (!file) return null;
  const course = await getCourseForTeacher(db, viewer, file.courseId).catch((error) => {
    if (error instanceof NotAllowedError) return null;
    throw error;
  });
  return course ? file : null;
}

export async function openFile(storage: StorageSettings, storageKey: string, range?: { start: number; end: number }) {
  return openStored(storage.uploadDir, storageKey, range);
}

/** Removes a file from the library and the disk. Refused while a lesson uses it. */
export async function deleteCourseFile(db: PrismaClient, viewer: Viewer, storage: StorageSettings, fileId: string) {
  const file = await findFileForViewer(db, viewer, fileId);
  if (!file) throw new NotAllowedError("That file was not found.");
  const used = await db.lessonFile.count({ where: { fileId: file.id } });
  if (used > 0) throw new NotAllowedError("Remove this file from its lessons first.");
  await db.courseFile.delete({ where: { id: file.id } });
  await removeStored(storage.uploadDir, file.storageKey);
  return { courseId: file.courseId };
}
