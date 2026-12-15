import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_ORGANIZATIONS, seedDemoData } from "../../prisma/demo-data";
import { asPlatform, createAdminDb, createTestDb, wipe } from "./helpers";

const app = createTestDb();
const admin = createAdminDb();
const db = asPlatform(app);

beforeEach(() => wipe(admin));
afterAll(async () => {
  await app.$disconnect();
  await admin.$disconnect();
});

describe("demo seed data", () => {
  it("loads every demo organization, marked as demo", async () => {
    await seedDemoData(app);
    const orgs = await db.organization.findMany();
    expect(orgs).toHaveLength(DEMO_ORGANIZATIONS.length);
    expect(orgs.every((org) => org.isDemo)).toBe(true);
  });

  it("uses only reserved example email domains", async () => {
    await seedDemoData(app);
    const users = await db.user.findMany();
    expect(users.length).toBeGreaterThan(0);
    expect(users.every((u) => /\.example\.(com|edu)$/.test(u.email))).toBe(true);
  });

  it("can run twice without making copies", async () => {
    await seedDemoData(app);
    const before = await db.membership.count();
    await seedDemoData(app);
    expect(await db.membership.count()).toBe(before);
  });
});
