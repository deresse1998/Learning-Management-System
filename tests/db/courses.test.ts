import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createSession, findViewer, type Viewer } from "@/core/auth/sessions";
import {
  createCourse,
  getCourseForTeacher,
  listMyCourses,
  NotAllowedError,
  setCourseStatus,
  updateCourse,
} from "@/modules/courses/service";
import { createTestDb, makeOrg, makePerson, wipe, type TestDb } from "./helpers";

const db = createTestDb();

beforeEach(() => wipe(db));
afterAll(() => db.$disconnect());

async function viewerFor(database: TestDb, orgId: string, role: "ADMIN" | "INSTRUCTOR" | "STUDENT"): Promise<Viewer> {
  const user = await makePerson(database, orgId, { role });
  const { token } = await createSession(database, { userId: user.id, organizationId: orgId, role });
  const viewer = await findViewer(database, token);
  if (!viewer) throw new Error("test viewer missing");
  return viewer;
}

const input = { code: "TEST 1001", title: "Test course", term: "", description: "" };

describe("courses", () => {
  it("creates a draft course with its creator as instructor", async () => {
    const org = await makeOrg(db);
    const teacher = await viewerFor(db, org.id, "INSTRUCTOR");
    const { id } = await createCourse(db, teacher, input);
    const course = await getCourseForTeacher(db, teacher, id);
    expect(course).toMatchObject({ code: "TEST 1001", title: "Test course", status: "DRAFT" });
    const members = await db.courseMember.findMany({ where: { courseId: id } });
    expect(members).toMatchObject([{ userId: teacher.userId, role: "INSTRUCTOR", organizationId: org.id }]);
  });

  it("rejects blank titles and codes", async () => {
    const org = await makeOrg(db);
    const teacher = await viewerFor(db, org.id, "INSTRUCTOR");
    await expect(createCourse(db, teacher, { ...input, title: "   " })).rejects.toThrow();
    await expect(createCourse(db, teacher, { ...input, code: "" })).rejects.toThrow();
  });

  it("publishes, archives and restores, and archived courses move to their own list", async () => {
    const org = await makeOrg(db);
    const teacher = await viewerFor(db, org.id, "INSTRUCTOR");
    const { id } = await createCourse(db, teacher, input);
    await setCourseStatus(db, teacher, id, "PUBLISHED");
    const published = await getCourseForTeacher(db, teacher, id);
    expect(published?.status).toBe("PUBLISHED");
    expect(published?.publishedAt).toBeInstanceOf(Date);

    await setCourseStatus(db, teacher, id, "ARCHIVED");
    expect(await listMyCourses(db, teacher)).toHaveLength(0);
    expect(await listMyCourses(db, teacher, { archived: true })).toHaveLength(1);

    await setCourseStatus(db, teacher, id, "DRAFT");
    expect((await getCourseForTeacher(db, teacher, id))?.archivedAt).toBeNull();
  });

  it("students cannot list, create or change courses", async () => {
    const org = await makeOrg(db);
    const teacher = await viewerFor(db, org.id, "INSTRUCTOR");
    const student = await viewerFor(db, org.id, "STUDENT");
    const { id } = await createCourse(db, teacher, input);
    await expect(listMyCourses(db, student)).rejects.toBeInstanceOf(NotAllowedError);
    await expect(createCourse(db, student, input)).rejects.toBeInstanceOf(NotAllowedError);
    await expect(setCourseStatus(db, student, id, "PUBLISHED")).rejects.toBeInstanceOf(NotAllowedError);
  });

  it("an instructor manages only their own courses; an admin manages all in the organization", async () => {
    const org = await makeOrg(db);
    const mine = await viewerFor(db, org.id, "INSTRUCTOR");
    const colleague = await viewerFor(db, org.id, "INSTRUCTOR");
    const admin = await viewerFor(db, org.id, "ADMIN");
    const { id } = await createCourse(db, mine, input);
    expect(await getCourseForTeacher(db, colleague, id)).toBeNull();
    await expect(updateCourse(db, colleague, id, { ...input, title: "Taken" })).rejects.toBeInstanceOf(NotAllowedError);
    expect(await getCourseForTeacher(db, admin, id)).not.toBeNull();
    expect(await listMyCourses(db, admin)).toHaveLength(1);
  });
});

describe("cross-organization isolation (ADR 0002)", () => {
  it("nobody in organization B can see or change organization A's courses, admins included", async () => {
    const orgA = await makeOrg(db, "a");
    const orgB = await makeOrg(db, "b");
    const teacherA = await viewerFor(db, orgA.id, "INSTRUCTOR");
    const adminB = await viewerFor(db, orgB.id, "ADMIN");
    const { id } = await createCourse(db, teacherA, input);

    expect(await listMyCourses(db, adminB)).toHaveLength(0);
    expect(await getCourseForTeacher(db, adminB, id)).toBeNull();
    await expect(updateCourse(db, adminB, id, { ...input, title: "Hacked" })).rejects.toBeInstanceOf(NotAllowedError);
    await expect(setCourseStatus(db, adminB, id, "ARCHIVED")).rejects.toBeInstanceOf(NotAllowedError);
    expect((await getCourseForTeacher(db, teacherA, id))?.title).toBe("Test course");
  });

  it("the database refuses a course member from another organization", async () => {
    const orgA = await makeOrg(db, "a");
    const orgB = await makeOrg(db, "b");
    const teacherA = await viewerFor(db, orgA.id, "INSTRUCTOR");
    const outsider = await makePerson(db, orgB.id, { role: "STUDENT" });
    const { id } = await createCourse(db, teacherA, input);
    await expect(
      db.courseMember.create({ data: { organizationId: orgA.id, courseId: id, userId: outsider.id, role: "STUDENT" } }),
    ).rejects.toThrow();
  });
});
