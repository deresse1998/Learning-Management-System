import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_ORGANIZATIONS, seedDemoData } from "../../prisma/demo-data";
import { createTestDb, wipe } from "./helpers";

const db = createTestDb();

beforeEach(() => wipe(db));
afterAll(() => db.$disconnect());

describe("demo seed data", () => {
  it("loads every demo organization, marked as demo", async () => {
    await seedDemoData(db);
    const orgs = await db.organization.findMany();
    expect(orgs).toHaveLength(DEMO_ORGANIZATIONS.length);
    expect(orgs.every((org) => org.isDemo)).toBe(true);
  });

  it("uses only reserved example email domains", async () => {
    await seedDemoData(db);
    const users = await db.user.findMany();
    expect(users.length).toBeGreaterThan(0);
    expect(users.every((u) => /\.example\.(com|edu)$/.test(u.email))).toBe(true);
  });

  it("can run twice without making copies", async () => {
    await seedDemoData(db);
    const before = await db.membership.count();
    await seedDemoData(db);
    expect(await db.membership.count()).toBe(before);
  });
});
