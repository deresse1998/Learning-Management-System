import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSession, findViewer, type Viewer } from "@/core/auth/sessions";
import { createCourse, NotAllowedError } from "@/modules/courses/service";
import {
  addLesson,
  addModule,
  attachFiles,
  deleteLesson,
  deleteModule,
  detachFile,
  getCourseOutline,
  getLesson,
  moveLesson,
  moveModule,
  setLessonPublished,
  updateLesson,
} from "@/modules/content/service";
import {
  deleteCourseFile,
  findFileForViewer,
  listCourseFiles,
  openFile,
  uploadCourseFile,
  UnsupportedFileError,
  type StorageSettings,
} from "@/modules/files/service";
import { createTestDb, makeOrg, makePerson, wipe, type TestDb } from "./helpers";

const db = createTestDb();
let storage: StorageSettings;

beforeAll(async () => {
  storage = { uploadDir: await mkdtemp(path.join(tmpdir(), "lms-uploads-")), maxBytes: 1024 * 1024 };
});
beforeEach(() => wipe(db));
afterAll(async () => {
  await db.$disconnect();
  await rm(storage.uploadDir, { recursive: true, force: true });
});

async function viewerFor(database: TestDb, orgId: string, role: "ADMIN" | "INSTRUCTOR" | "STUDENT"): Promise<Viewer> {
  const user = await makePerson(database, orgId, { role });
  const { token } = await createSession(database, { userId: user.id, organizationId: orgId, role });
  const viewer = await findViewer(database, token);
  if (!viewer) throw new Error("test viewer missing");
  return viewer;
}

const courseInput = { code: "TEST 1001", title: "Test course", term: "", description: "" };

async function setup() {
  const org = await makeOrg(db);
  const teacher = await viewerFor(db, org.id, "INSTRUCTOR");
  const course = await createCourse(db, teacher, courseInput);
  return { org, teacher, courseId: course.id };
}

function upload(fileName: string, text = "%PDF-1.4 test") {
  return { fileName, body: Readable.from([Buffer.from(text)]) };
}

describe("modules and lessons", () => {
  it("adds modules and lessons in order and moves them", async () => {
    const { teacher, courseId } = await setup();
    const m1 = await addModule(db, teacher, courseId, "Week 1");
    const m2 = await addModule(db, teacher, courseId, "Week 2");
    const a = await addLesson(db, teacher, m1.id, "Safety", "Shop rules");
    const b = await addLesson(db, teacher, m1.id, "Tools", "Shop rules");

    await moveModule(db, teacher, m2.id, "up");
    await moveLesson(db, teacher, b.id, "up");
    const outline = await getCourseOutline(db, teacher, courseId);
    expect(outline.map((m) => m.title)).toEqual(["Week 2", "Week 1"]);
    expect(outline[1].lessons.map((l) => l.title)).toEqual(["Tools", "Safety"]);
    expect(outline[1].lessons[0].topic).toBe("Shop rules");
    expect(a.id).toBeTruthy();
  });

  it("rejects blank module and lesson titles", async () => {
    const { teacher, courseId } = await setup();
    await expect(addModule(db, teacher, courseId, "  ")).rejects.toThrow();
    const m = await addModule(db, teacher, courseId, "Week 1");
    await expect(addLesson(db, teacher, m.id, "")).rejects.toThrow();
  });

  it("edits a lesson, moves it to another module and publishes it", async () => {
    const { teacher, courseId } = await setup();
    const m1 = await addModule(db, teacher, courseId, "Week 1");
    const m2 = await addModule(db, teacher, courseId, "Week 2");
    const lesson = await addLesson(db, teacher, m1.id, "Safety");
    await updateLesson(db, teacher, lesson.id, { title: "Shop safety", topic: "Intro", body: "Read this first.", moduleId: m2.id });
    await setLessonPublished(db, teacher, lesson.id, true);
    const saved = await getLesson(db, teacher, lesson.id);
    expect(saved).toMatchObject({ title: "Shop safety", topic: "Intro", body: "Read this first.", moduleId: m2.id, isPublished: true });
  });

  it("only deletes empty modules", async () => {
    const { teacher, courseId } = await setup();
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await expect(deleteModule(db, teacher, m.id)).rejects.toBeInstanceOf(NotAllowedError);
    await deleteLesson(db, teacher, lesson.id);
    await deleteModule(db, teacher, m.id);
    expect(await getCourseOutline(db, teacher, courseId)).toHaveLength(0);
  });

  it("keeps lessons from moving into another course's module", async () => {
    const { teacher, courseId } = await setup();
    const other = await createCourse(db, teacher, { ...courseInput, code: "TEST 2002" });
    const m1 = await addModule(db, teacher, courseId, "Week 1");
    const foreign = await addModule(db, teacher, other.id, "Elsewhere");
    const lesson = await addLesson(db, teacher, m1.id, "Safety");
    await expect(
      updateLesson(db, teacher, lesson.id, { title: "Safety", topic: "", body: "", moduleId: foreign.id }),
    ).rejects.toBeInstanceOf(NotAllowedError);
  });

  it("does not let an instructor who does not teach the course change it", async () => {
    const { org, teacher, courseId } = await setup();
    const stranger = await viewerFor(db, org.id, "INSTRUCTOR");
    const m = await addModule(db, teacher, courseId, "Week 1");
    await expect(addModule(db, stranger, courseId, "Mine")).rejects.toBeInstanceOf(NotAllowedError);
    await expect(addLesson(db, stranger, m.id, "Mine")).rejects.toBeInstanceOf(NotAllowedError);
    const admin = await viewerFor(db, org.id, "ADMIN");
    await addLesson(db, admin, m.id, "Admin lesson");
  });
});

describe("course files", () => {
  it("uploads a file, attaches it to a lesson and reads it back", async () => {
    const { teacher, courseId } = await setup();
    const file = await uploadCourseFile(db, teacher, storage, courseId, upload("Week 1 notes.pdf"));
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await attachFiles(db, teacher, lesson.id, [file.id, file.id]);

    const saved = await getLesson(db, teacher, lesson.id);
    expect(saved?.files.map((f) => f.file.originalName)).toEqual(["Week 1 notes.pdf"]);
    const [listed] = await listCourseFiles(db, teacher, courseId);
    expect(listed).toMatchObject({ mimeType: "application/pdf", size: 13, lessonCount: 1 });

    const found = await findFileForViewer(db, teacher, file.id);
    const opened = await openFile(storage, found!.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of opened.stream) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).toString()).toBe("%PDF-1.4 test");
  });

  it("refuses file types that are not on the list", async () => {
    const { teacher, courseId } = await setup();
    await expect(uploadCourseFile(db, teacher, storage, courseId, upload("page.html"))).rejects.toBeInstanceOf(UnsupportedFileError);
    await expect(uploadCourseFile(db, teacher, storage, courseId, upload("tool.exe"))).rejects.toBeInstanceOf(UnsupportedFileError);
    expect(await listCourseFiles(db, teacher, courseId)).toHaveLength(0);
  });

  it("will not delete a file a lesson still uses", async () => {
    const { teacher, courseId } = await setup();
    const file = await uploadCourseFile(db, teacher, storage, courseId, upload("slides.pptx"));
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await attachFiles(db, teacher, lesson.id, [file.id]);
    await expect(deleteCourseFile(db, teacher, storage, file.id)).rejects.toBeInstanceOf(NotAllowedError);
    await detachFile(db, teacher, lesson.id, file.id);
    await deleteCourseFile(db, teacher, storage, file.id);
    expect(await listCourseFiles(db, teacher, courseId)).toHaveLength(0);
  });

  it("does not attach a file from another course", async () => {
    const { teacher, courseId } = await setup();
    const other = await createCourse(db, teacher, { ...courseInput, code: "TEST 2002" });
    const foreign = await uploadCourseFile(db, teacher, storage, other.id, upload("other.pdf"));
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await attachFiles(db, teacher, lesson.id, [foreign.id]);
    expect((await getLesson(db, teacher, lesson.id))?.files).toHaveLength(0);
  });

  it("the database refuses a lesson-file link across courses", async () => {
    const { org, teacher, courseId } = await setup();
    const other = await createCourse(db, teacher, { ...courseInput, code: "TEST 2002" });
    const foreign = await uploadCourseFile(db, teacher, storage, other.id, upload("other.pdf"));
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await expect(
      db.lessonFile.create({ data: { organizationId: org.id, courseId, lessonId: lesson.id, fileId: foreign.id, position: 1 } }),
    ).rejects.toThrow();
  });

  it("students cannot open course files yet", async () => {
    const { org, teacher, courseId } = await setup();
    const file = await uploadCourseFile(db, teacher, storage, courseId, upload("notes.pdf"));
    const student = await viewerFor(db, org.id, "STUDENT");
    expect(await findFileForViewer(db, student, file.id)).toBeNull();
  });
});

describe("deleting a course", () => {
  it("removes its modules, lessons and file records", async () => {
    const { teacher, courseId } = await setup();
    const file = await uploadCourseFile(db, teacher, storage, courseId, upload("notes.pdf"));
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    await attachFiles(db, teacher, lesson.id, [file.id]);
    await db.course.delete({ where: { id: courseId } });
    expect(await db.lesson.count()).toBe(0);
    expect(await db.courseModule.count()).toBe(0);
    expect(await db.courseFile.count()).toBe(0);
    expect(await db.lessonFile.count()).toBe(0);
  });
});

describe("organization isolation", () => {
  it("another organization cannot see or change this course's content or files", async () => {
    const { teacher, courseId } = await setup();
    const m = await addModule(db, teacher, courseId, "Week 1");
    const lesson = await addLesson(db, teacher, m.id, "Safety");
    const file = await uploadCourseFile(db, teacher, storage, courseId, upload("notes.pdf"));

    const otherOrg = await makeOrg(db, "other");
    const outsider = await viewerFor(db, otherOrg.id, "ADMIN");

    await expect(getCourseOutline(db, outsider, courseId)).rejects.toBeInstanceOf(NotAllowedError);
    await expect(addModule(db, outsider, courseId, "Mine")).rejects.toBeInstanceOf(NotAllowedError);
    await expect(addLesson(db, outsider, m.id, "Mine")).rejects.toBeInstanceOf(NotAllowedError);
    expect(await getLesson(db, outsider, lesson.id)).toBeNull();
    await expect(deleteLesson(db, outsider, lesson.id)).rejects.toBeInstanceOf(NotAllowedError);
    await expect(listCourseFiles(db, outsider, courseId)).rejects.toBeInstanceOf(NotAllowedError);
    expect(await findFileForViewer(db, outsider, file.id)).toBeNull();
    await expect(deleteCourseFile(db, outsider, storage, file.id)).rejects.toBeInstanceOf(NotAllowedError);
    await expect(uploadCourseFile(db, outsider, storage, courseId, upload("x.pdf"))).rejects.toBeInstanceOf(NotAllowedError);
  });
});
