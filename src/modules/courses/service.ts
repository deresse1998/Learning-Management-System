import type { PrismaClient } from "@/generated/prisma/client";
import { CourseRole, CourseStatus } from "@/generated/prisma/enums";
import { canTeach, type Viewer } from "@/core/auth/sessions";
import { courseIdSchema, courseInputSchema, type CourseInput } from "./schema";

/**
 * Courses. Every function takes the signed-in Viewer and only ever touches
 * rows in the viewer's organization (ADR 0002). Instructors see the courses
 * they teach; organization admins see every course in their organization.
 */

export class NotAllowedError extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
    this.name = "NotAllowedError";
  }
}

const courseSummary = {
  id: true,
  code: true,
  title: true,
  term: true,
  status: true,
  updatedAt: true,
  _count: { select: { members: { where: { role: CourseRole.STUDENT } } } },
} as const;

function assertTeacher(viewer: Viewer) {
  if (!canTeach(viewer)) throw new NotAllowedError();
}

/** Courses this viewer may manage: admins see all, instructors their own. */
function manageableWhere(viewer: Viewer) {
  return viewer.role === "ADMIN"
    ? { organizationId: viewer.organizationId }
    : {
        organizationId: viewer.organizationId,
        members: { some: { userId: viewer.userId, role: CourseRole.INSTRUCTOR } },
      };
}

export async function listMyCourses(db: PrismaClient, viewer: Viewer, options: { archived?: boolean } = {}) {
  assertTeacher(viewer);
  const rows = await db.course.findMany({
    where: {
      ...manageableWhere(viewer),
      status: options.archived ? CourseStatus.ARCHIVED : { not: CourseStatus.ARCHIVED },
    },
    orderBy: [{ updatedAt: "desc" }],
    select: courseSummary,
  });
  return rows.map(({ _count, ...course }) => ({ ...course, studentCount: _count.members }));
}

export type CourseSummary = Awaited<ReturnType<typeof listMyCourses>>[number];

/** One course, or null when it does not exist or the viewer may not manage it. */
export async function getCourseForTeacher(db: PrismaClient, viewer: Viewer, courseId: string) {
  assertTeacher(viewer);
  if (!courseIdSchema.safeParse(courseId).success) return null;
  return db.course.findFirst({
    where: { id: courseId, ...manageableWhere(viewer) },
    select: {
      id: true,
      code: true,
      title: true,
      term: true,
      description: true,
      status: true,
      publishedAt: true,
      archivedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function createCourse(db: PrismaClient, viewer: Viewer, input: CourseInput) {
  assertTeacher(viewer);
  const data = courseInputSchema.parse(input);
  return db.course.create({
    data: {
      ...data,
      organizationId: viewer.organizationId,
      createdById: viewer.userId,
      members: {
        create: { userId: viewer.userId, role: CourseRole.INSTRUCTOR },
      },
    },
    select: { id: true },
  });
}

async function requireManageable(db: PrismaClient, viewer: Viewer, courseId: string) {
  const course = await getCourseForTeacher(db, viewer, courseId);
  if (!course) throw new NotAllowedError("That course was not found.");
  return course;
}

export async function updateCourse(db: PrismaClient, viewer: Viewer, courseId: string, input: CourseInput) {
  await requireManageable(db, viewer, courseId);
  const data = courseInputSchema.parse(input);
  await db.course.update({ where: { organizationId_id: { organizationId: viewer.organizationId, id: courseId } }, data });
}

/** Publish, move back to draft, archive or restore. */
export async function setCourseStatus(db: PrismaClient, viewer: Viewer, courseId: string, status: CourseStatus) {
  const course = await requireManageable(db, viewer, courseId);
  const now = new Date();
  await db.course.update({
    where: { organizationId_id: { organizationId: viewer.organizationId, id: courseId } },
    data: {
      status,
      publishedAt: status === CourseStatus.PUBLISHED ? (course.publishedAt ?? now) : course.publishedAt,
      archivedAt: status === CourseStatus.ARCHIVED ? now : null,
    },
  });
}
