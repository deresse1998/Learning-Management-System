import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { asPlatform, createAdminDb, createTestDb, makeOrg, wipe } from "./helpers";

const app = createTestDb();
const admin = createAdminDb();
const db = asPlatform(app);

beforeEach(() => wipe(admin));
afterAll(async () => {
  await app.$disconnect();
  await admin.$disconnect();
});

describe("organizations", () => {
  it("creates an organization with default settings", async () => {
    const org = await makeOrg(db);
    const settings = await db.organizationSettings.findUniqueOrThrow({
      where: { organizationId: org.id },
    });
    expect(org.status).toBe("ACTIVE");
    expect(settings.timezone).toBe("America/New_York");
  });

  it("rejects a slug with spaces or capitals", async () => {
    await expect(
      db.organization.create({ data: { slug: "Bad Slug", name: "Bad" } }),
    ).rejects.toThrow(/organizations_slug_format/);
  });

  it("rejects a brand color that is not #RRGGBB", async () => {
    await expect(
      db.organization.create({ data: { slug: "colors", name: "Colors", primaryColor: "blue" } }),
    ).rejects.toThrow(/organizations_primary_color_hex/);
  });

  it("deleting an organization removes its own records only", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    for (const org of [a, b]) {
      const dept = await db.department.create({ data: { organizationId: org.id, name: "Shop" } });
      const user = await db.user.create({ data: { email: `${org.slug}@example.com` } });
      await db.membership.create({
        data: { organizationId: org.id, userId: user.id, departmentId: dept.id },
      });
    }
    await db.organization.delete({ where: { id: a.id } });
    expect(await db.department.count({ where: { organizationId: a.id } })).toBe(0);
    expect(await db.membership.count({ where: { organizationId: a.id } })).toBe(0);
    expect(await db.department.count({ where: { organizationId: b.id } })).toBe(1);
    expect(await db.membership.count({ where: { organizationId: b.id } })).toBe(1);
  });
});

describe("departments and campuses", () => {
  it("allows the same department name in different organizations", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    await db.department.create({ data: { organizationId: a.id, name: "Welding" } });
    await db.department.create({ data: { organizationId: b.id, name: "Welding" } });
    expect(await db.department.count()).toBe(2);
  });

  it("rejects a duplicate department name inside one organization", async () => {
    const a = await makeOrg(db);
    await db.department.create({ data: { organizationId: a.id, name: "Welding" } });
    await expect(
      db.department.create({ data: { organizationId: a.id, name: "Welding" } }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("supports nested departments in the same organization", async () => {
    const a = await makeOrg(db);
    const school = await db.department.create({ data: { organizationId: a.id, name: "School" } });
    const child = await db.department.create({
      data: { organizationId: a.id, name: "Machining", parentId: school.id },
    });
    expect(child.parentId).toBe(school.id);
  });
});

describe("cross-organization links are impossible", () => {
  it("a department cannot have a parent in another organization", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    const parentInB = await db.department.create({ data: { organizationId: b.id, name: "B dept" } });
    await expect(
      db.department.create({
        data: { organizationId: a.id, name: "A dept", parentId: parentInB.id },
      }),
    ).rejects.toThrow(/departments_organization_id_parent_id_fkey/);
  });

  it("a membership cannot use another organization's department", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    const deptInB = await db.department.create({ data: { organizationId: b.id, name: "B dept" } });
    const user = await db.user.create({ data: { email: "person@example.com" } });
    await expect(
      db.membership.create({
        data: { organizationId: a.id, userId: user.id, departmentId: deptInB.id },
      }),
    ).rejects.toThrow(/memberships_organization_id_department_id_fkey/);
  });

  it("a membership cannot use another organization's campus", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    const campusInB = await db.campus.create({ data: { organizationId: b.id, name: "B site" } });
    const user = await db.user.create({ data: { email: "person@example.com" } });
    await expect(
      db.membership.create({
        data: { organizationId: a.id, userId: user.id, campusId: campusInB.id },
      }),
    ).rejects.toThrow(/memberships_organization_id_campus_id_fkey/);
  });
});

describe("users and memberships", () => {
  it("stores emails in lowercase only", async () => {
    await expect(db.user.create({ data: { email: "Person@Example.com" } })).rejects.toThrow(/users_email_lowercase/);
  });

  it("lets one person belong to two organizations", async () => {
    const a = await makeOrg(db, "a");
    const b = await makeOrg(db, "b");
    const user = await db.user.create({ data: { email: "both@example.com" } });
    await db.membership.create({ data: { organizationId: a.id, userId: user.id } });
    await db.membership.create({ data: { organizationId: b.id, userId: user.id } });
    expect(await db.membership.count({ where: { userId: user.id } })).toBe(2);
  });

  it("rejects joining the same organization twice", async () => {
    const a = await makeOrg(db);
    const user = await db.user.create({ data: { email: "once@example.com" } });
    await db.membership.create({ data: { organizationId: a.id, userId: user.id } });
    await expect(
      db.membership.create({ data: { organizationId: a.id, userId: user.id } }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("rejects a duplicate student or employee number inside one organization", async () => {
    const a = await makeOrg(db);
    const u1 = await db.user.create({ data: { email: "one@example.com" } });
    const u2 = await db.user.create({ data: { email: "two@example.com" } });
    await db.membership.create({ data: { organizationId: a.id, userId: u1.id, externalId: "S1" } });
    await expect(
      db.membership.create({ data: { organizationId: a.id, userId: u2.id, externalId: "S1" } }),
    ).rejects.toMatchObject({ code: "P2002" });
  });
});
