import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { withTenant } from "@/core/tenant";
import { createTestDb, makeOrg, wipe } from "./helpers";

const db = createTestDb();
const asTenant = <T>(orgId: string, work: Parameters<typeof withTenant<T>>[1]) =>
  withTenant(orgId, work, db);

beforeEach(() => wipe(db));
afterAll(() => db.$disconnect());

/** Two organizations, each with a department, campus and one member. */
async function twoOrganizations() {
  const result = [];
  for (const label of ["a", "b"]) {
    const org = await makeOrg(db, label);
    const department = await db.department.create({ data: { organizationId: org.id, name: `${label} dept` } });
    const campus = await db.campus.create({ data: { organizationId: org.id, name: `${label} campus` } });
    const user = await db.user.create({
      data: {
        email: `${label}-member@example.com`,
        profile: { create: { firstName: label.toUpperCase(), lastName: "Member" } },
      },
    });
    await db.membership.create({
      data: { organizationId: org.id, userId: user.id, departmentId: department.id },
    });
    result.push({ org, department, campus, user });
  }
  const [a, b] = result;
  return { a: a!, b: b! };
}

describe("reading: each organization sees only its own rows", () => {
  it("organizations, settings, departments, campuses and memberships", async () => {
    const { a } = await twoOrganizations();
    await asTenant(a.org.id, async (tx) => {
      expect((await tx.organization.findMany()).map((o) => o.id)).toEqual([a.org.id]);
      expect((await tx.organizationSettings.findMany()).map((s) => s.organizationId)).toEqual([a.org.id]);
      expect((await tx.department.findMany()).map((d) => d.id)).toEqual([a.department.id]);
      expect((await tx.campus.findMany()).map((c) => c.id)).toEqual([a.campus.id]);
      expect((await tx.membership.findMany()).map((m) => m.organizationId)).toEqual([a.org.id]);
    });
  });

  it("users and profiles of its own members only", async () => {
    const { a } = await twoOrganizations();
    await asTenant(a.org.id, async (tx) => {
      expect((await tx.user.findMany()).map((u) => u.id)).toEqual([a.user.id]);
      expect((await tx.userProfile.findMany()).map((p) => p.userId)).toEqual([a.user.id]);
    });
  });

  it("a person in two organizations is visible to both", async () => {
    const { a, b } = await twoOrganizations();
    await db.membership.create({ data: { organizationId: b.org.id, userId: a.user.id } });
    const seenByB = await asTenant(b.org.id, (tx) => tx.user.findMany({ orderBy: { email: "asc" } }));
    expect(seenByB.map((u) => u.email)).toEqual(["a-member@example.com", "b-member@example.com"]);
  });

  it("looking up another organization's record by id finds nothing", async () => {
    const { a, b } = await twoOrganizations();
    const found = await asTenant(a.org.id, (tx) =>
      tx.department.findUnique({ where: { id: b.department.id } }),
    );
    expect(found).toBeNull();
  });
});

describe("writing: other organizations' rows cannot be changed", () => {
  it("creating a department for another organization is refused", async () => {
    const { a, b } = await twoOrganizations();
    await expect(
      asTenant(a.org.id, (tx) =>
        tx.department.create({ data: { organizationId: b.org.id, name: "Sneaky" } }),
      ),
    ).rejects.toThrow(/row-level security/i);
    expect(await db.department.count({ where: { organizationId: b.org.id } })).toBe(1);
  });

  it("bulk updates and deletes touch only the current organization", async () => {
    const { a, b } = await twoOrganizations();
    const renamed = await asTenant(a.org.id, (tx) =>
      tx.department.updateMany({ data: { code: "X" } }),
    );
    const removed = await asTenant(a.org.id, (tx) => tx.campus.deleteMany());
    expect(renamed.count).toBe(1);
    expect(removed.count).toBe(1);
    expect((await db.department.findUniqueOrThrow({ where: { id: b.department.id } })).code).toBeNull();
    expect(await db.campus.count({ where: { organizationId: b.org.id } })).toBe(1);
  });

  it("moving a record into another organization is refused", async () => {
    const { a, b } = await twoOrganizations();
    await expect(
      asTenant(a.org.id, (tx) =>
        tx.campus.update({ where: { id: a.campus.id }, data: { organizationId: b.org.id } }),
      ),
    ).rejects.toThrow();
    expect(await db.campus.count({ where: { organizationId: a.org.id } })).toBe(1);
  });

  it("creating users is not allowed from inside an organization", async () => {
    const { a } = await twoOrganizations();
    await expect(
      asTenant(a.org.id, (tx) => tx.user.create({ data: { email: "new@example.com" } })),
    ).rejects.toThrow(/permission denied/i);
  });
});

describe("deny by default", () => {
  it("the restricted role with no organization set sees nothing", async () => {
    await twoOrganizations();
    const counts = await db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET LOCAL ROLE lms_app");
      const [{ n }] = await tx.$queryRaw<{ n: bigint }[]>`
        SELECT (SELECT count(*) FROM organizations) + (SELECT count(*) FROM departments)
             + (SELECT count(*) FROM memberships) + (SELECT count(*) FROM users) AS n`;
      return Number(n);
    });
    expect(counts).toBe(0);
  });

  it("an invalid organization id is rejected before reaching the database", async () => {
    await expect(asTenant("not-an-id", (tx) => tx.department.findMany())).rejects.toThrow(
      /organizationId/,
    );
  });

  it("the organization setting does not leak after the transaction ends", async () => {
    const { a } = await twoOrganizations();
    await asTenant(a.org.id, (tx) => tx.department.findMany());
    const [row] = await db.$queryRaw<{ org: string | null; role: string }[]>`
      SELECT nullif(current_setting('app.organization_id', true), '') AS org, current_user AS role`;
    expect(row?.org).toBeNull();
    expect(row?.role).not.toBe("lms_app");
  });

  it("two organizations working at the same time stay separate", async () => {
    const { a, b } = await twoOrganizations();
    const [seenByA, seenByB] = await Promise.all([
      asTenant(a.org.id, (tx) => tx.department.findMany()),
      asTenant(b.org.id, (tx) => tx.department.findMany()),
    ]);
    expect(seenByA.map((d) => d.id)).toEqual([a.department.id]);
    expect(seenByB.map((d) => d.id)).toEqual([b.department.id]);
  });
});

describe("every organization table is protected", () => {
  it("has Row-Level Security turned on and at least one policy", async () => {
    const tables = await db.$queryRaw<{ table_name: string; rls: boolean; policies: bigint }[]>`
      SELECT c.relname AS table_name, c.relrowsecurity AS rls,
             (SELECT count(*) FROM pg_policies p WHERE p.tablename = c.relname) AS policies
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      WHERE c.relkind = 'r'
        AND c.relname <> '_prisma_migrations'
      ORDER BY c.relname`;
    const unprotected = tables
      .filter((t) => !t.rls || Number(t.policies) === 0)
      .map((t) => t.table_name);
    expect(tables.length).toBeGreaterThan(0);
    expect(unprotected).toEqual([]);
  });
});
