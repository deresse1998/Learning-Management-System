import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashPassword } from "@/core/auth/password";
import { checkCredentials, createSession, deleteExpiredSessions, deleteSession, findViewer, hashToken } from "@/core/auth/sessions";
import { createTestDb, makeOrg, makePerson, wipe } from "./helpers";

const db = createTestDb();
let hash: string;

beforeAll(async () => {
  hash = await hashPassword("right-password-1");
});
beforeEach(() => wipe(db));
afterAll(() => db.$disconnect());

describe("checking an email and password", () => {
  it("accepts the right password, any letter case in the email", async () => {
    const org = await makeOrg(db);
    const user = await makePerson(db, org.id, { passwordHash: hash, role: "STUDENT" });
    const target = await checkCredentials(db, user.email.toUpperCase(), "right-password-1");
    expect(target).toEqual({ userId: user.id, organizationId: org.id, role: "STUDENT" });
  });

  it("refuses a wrong password, an unknown email and an account with no password", async () => {
    const org = await makeOrg(db);
    const user = await makePerson(db, org.id, { passwordHash: hash });
    const noPassword = await makePerson(db, org.id);
    expect(await checkCredentials(db, user.email, "wrong-password-1")).toBeNull();
    expect(await checkCredentials(db, "nobody@example.edu", "right-password-1")).toBeNull();
    expect(await checkCredentials(db, noPassword.email, "")).toBeNull();
  });

  it("refuses deactivated people and deactivated memberships", async () => {
    const org = await makeOrg(db);
    const a = await makePerson(db, org.id, { passwordHash: hash });
    const b = await makePerson(db, org.id, { passwordHash: hash });
    await db.user.update({ where: { id: a.id }, data: { status: "DEACTIVATED" } });
    await db.membership.updateMany({ where: { userId: b.id }, data: { status: "DEACTIVATED" } });
    expect(await checkCredentials(db, a.email, "right-password-1")).toBeNull();
    expect(await checkCredentials(db, b.email, "right-password-1")).toBeNull();
  });
});

describe("sessions", () => {
  it("stores only a hash of the token and finds the signed-in person", async () => {
    const org = await makeOrg(db);
    const user = await makePerson(db, org.id, { firstName: "Jo" });
    const { token } = await createSession(db, { userId: user.id, organizationId: org.id, role: "INSTRUCTOR" });
    const row = await db.session.findFirstOrThrow();
    expect(row.tokenHash).toBe(hashToken(token));
    expect(row.tokenHash).not.toContain(token);
    const viewer = await findViewer(db, token);
    expect(viewer).toMatchObject({ userId: user.id, organizationId: org.id, role: "INSTRUCTOR", firstName: "Jo" });
  });

  it("ends at sign-out, at expiry, and when the person is deactivated", async () => {
    const org = await makeOrg(db);
    const user = await makePerson(db, org.id);
    const target = { userId: user.id, organizationId: org.id, role: "INSTRUCTOR" as const };

    const signedOut = await createSession(db, target);
    await deleteSession(db, signedOut.token);
    expect(await findViewer(db, signedOut.token)).toBeNull();

    const old = await createSession(db, target, new Date(Date.now() - 15 * 24 * 60 * 60 * 1000));
    expect(await findViewer(db, old.token)).toBeNull();
    expect(await deleteExpiredSessions(db)).toBe(1);

    const live = await createSession(db, target);
    await db.user.update({ where: { id: user.id }, data: { status: "DEACTIVATED" } });
    expect(await findViewer(db, live.token)).toBeNull();
  });

  it("ignores made-up tokens", async () => {
    expect(await findViewer(db, "not-a-real-token")).toBeNull();
    expect(await findViewer(db, "")).toBeNull();
  });
});
