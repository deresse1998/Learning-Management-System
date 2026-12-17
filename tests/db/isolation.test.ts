import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { assertSafeRuntimeRole, inspectRuntimeRole } from "@/core/db";
import { TenantAccessError, withOrganizationMember, withTenant } from "@/core/tenant";
import { asPlatform, createAdminDb, createTestDb, makeOrg, wipe } from "./helpers";

const app = createTestDb();
const admin = createAdminDb();
const db = asPlatform(app);
const asTenant = <T>(orgId: string, work: Parameters<typeof withTenant<T>>[1]) =>
  withTenant(orgId, work, app);

beforeEach(() => wipe(admin));
afterAll(async () => {
  await app.$disconnect();
  await admin.$disconnect();
});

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
    const counts = await app.$transaction(async (tx) => {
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
    const [row] = await app.$queryRaw<{ org: string | null; role: string }[]>`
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
    const tables = await admin.$queryRaw<{ table_name: string; rls: boolean; policies: bigint }[]>`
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

describe("the app's database role cannot get around Row-Level Security", () => {
  it("is not a superuser, cannot bypass RLS, owns nothing and inherits no rights", async () => {
    const report = await inspectRuntimeRole(app);
    expect(report).toMatchObject({
      superuser: false,
      bypassesRowLevelSecurity: false,
      inheritsRights: false,
      ownsTables: 0,
    });
    await expect(assertSafeRuntimeRole(app)).resolves.toBeUndefined();
  });

  it("the start-up check refuses the migration (owner) connection", async () => {
    await expect(assertSafeRuntimeRole(admin)).rejects.toThrow(/Unsafe database role/);
  });

  it("neither lms_app nor lms_platform can bypass RLS or log in", async () => {
    const roles = await admin.$queryRaw<{ rolname: string; rolbypassrls: boolean; rolcanlogin: boolean; rolsuper: boolean }[]>`
      SELECT rolname, rolbypassrls, rolcanlogin, rolsuper FROM pg_roles
      WHERE rolname IN ('lms_app', 'lms_platform') ORDER BY rolname`;
    expect(roles).toEqual([
      { rolname: "lms_app", rolbypassrls: false, rolcanlogin: false, rolsuper: false },
      { rolname: "lms_platform", rolbypassrls: false, rolcanlogin: false, rolsuper: false },
    ]);
  });

  it("a query outside any context is refused, not silently unrestricted", async () => {
    await twoOrganizations();
    await expect(app.department.findMany()).rejects.toThrow(/permission denied/i);
    await expect(app.user.findMany()).rejects.toThrow(/permission denied/i);
  });

  it("the table owner is limited by RLS too (FORCE ROW LEVEL SECURITY)", async () => {
    const tables = await admin.$queryRaw<{ relname: string; forced: boolean }[]>`
      SELECT c.relname, c.relforcerowsecurity AS forced FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      WHERE c.relkind = 'r' AND c.relname <> '_prisma_migrations'`;
    expect(tables.filter((t) => !t.forced).map((t) => t.relname)).toEqual([]);
  });
});

describe("switching organizations", () => {
  it("a member of A cannot open B", async () => {
    const { a, b } = await twoOrganizations();
    await expect(
      withOrganizationMember({ userId: a.user.id, organizationId: b.org.id }, (tx) => tx.department.findMany(), app),
    ).rejects.toBeInstanceOf(TenantAccessError);
  });

  it("a member of A sees only A", async () => {
    const { a } = await twoOrganizations();
    await db.membership.updateMany({ where: { userId: a.user.id }, data: { status: "ACTIVE" } });
    const departments = await withOrganizationMember(
      { userId: a.user.id, organizationId: a.org.id },
      (tx) => tx.department.findMany(),
      app,
    );
    expect(departments.map((d) => d.id)).toEqual([a.department.id]);
  });

  it("invited, deactivated, suspended or unknown members are refused", async () => {
    const { a } = await twoOrganizations();
    const open = () =>
      withOrganizationMember({ userId: a.user.id, organizationId: a.org.id }, (tx) => tx.campus.count(), app);

    await expect(open()).rejects.toBeInstanceOf(TenantAccessError); // still INVITED
    await db.membership.updateMany({ where: { userId: a.user.id }, data: { status: "ACTIVE" } });
    await expect(open()).resolves.toBe(1);

    await db.user.update({ where: { id: a.user.id }, data: { status: "DEACTIVATED" } });
    await expect(open()).rejects.toBeInstanceOf(TenantAccessError);
    await db.user.update({ where: { id: a.user.id }, data: { status: "ACTIVE" } });

    await db.organization.update({ where: { id: a.org.id }, data: { status: "SUSPENDED" } });
    await expect(open()).rejects.toBeInstanceOf(TenantAccessError);

    await expect(
      withOrganizationMember({ userId: "not-an-id", organizationId: a.org.id }, (tx) => tx.campus.count(), app),
    ).rejects.toBeInstanceOf(TenantAccessError);
  });

  it("code inside a tenant context cannot run raw SQL to switch organizations", async () => {
    const { a, b } = await twoOrganizations();
    await expect(
      asTenant(a.org.id, async (tx) => {
        const raw = tx as unknown as { $executeRawUnsafe: (sql: string) => Promise<number> };
        await raw.$executeRawUnsafe(`SELECT set_config('app.organization_id', '${b.org.id}', true)`);
      }),
    ).rejects.toBeInstanceOf(TenantAccessError);
  });
});

describe("transactions and the connection pool", () => {
  it("a failed piece of work is rolled back completely", async () => {
    const { a } = await twoOrganizations();
    await expect(
      asTenant(a.org.id, async (tx) => {
        await tx.department.create({ data: { organizationId: a.org.id, name: "Half done" } });
        throw new Error("something went wrong");
      }),
    ).rejects.toThrow("something went wrong");
    expect(await db.department.count({ where: { name: "Half done" } })).toBe(0);
  });

  it("after a failure, the same connection carries no organization or role", async () => {
    const { a } = await twoOrganizations();
    const single = createTestDb({ maxConnections: 1 });
    try {
      await expect(
        withTenant(a.org.id, async () => {
          throw new Error("fail");
        }, single),
      ).rejects.toThrow("fail");
      const [row] = await single.$queryRaw<{ org: string | null; role: string }[]>`
        SELECT nullif(current_setting('app.organization_id', true), '') AS org, current_user AS role`;
      expect(row?.org).toBeNull();
      expect(row?.role).not.toBe("lms_app");
      await expect(single.department.findMany()).rejects.toThrow(/permission denied/i);
    } finally {
      await single.$disconnect();
    }
  });

  it("one shared connection alternating between organizations never mixes them", async () => {
    const { a, b } = await twoOrganizations();
    const single = createTestDb({ maxConnections: 1 });
    try {
      for (let round = 0; round < 10; round += 1) {
        const org = round % 2 === 0 ? a : b;
        const seen = await withTenant(org.org.id, (tx) => tx.department.findMany(), single);
        expect(seen.map((d) => d.id)).toEqual([org.department.id]);
      }
    } finally {
      await single.$disconnect();
    }
  });

  it("many requests at once on a small pool stay separate", async () => {
    const { a, b } = await twoOrganizations();
    const pool = createTestDb({ maxConnections: 2 });
    try {
      const jobs = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? a : b));
      const results = await Promise.all(
        jobs.map((org) => withTenant(org.org.id, (tx) => tx.campus.findMany(), pool)),
      );
      results.forEach((seen, i) => expect(seen.map((c) => c.id)).toEqual([jobs[i]!.campus.id]));
    } finally {
      await pool.$disconnect();
    }
  });
});

describe("future tables cannot be added unprotected", () => {
  it("every table with organization_id has an lms_app policy on app_current_organization_id", async () => {
    const rows = await admin.$queryRaw<{ table_name: string; ok: boolean }[]>`
      SELECT c.table_name,
             EXISTS (
               SELECT 1 FROM pg_policies p
               WHERE p.schemaname = 'public' AND p.tablename = c.table_name
                 AND 'lms_app' = ANY (p.roles)
                 AND p.qual LIKE '%app_current_organization_id()%'
             ) AS ok
      FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.column_name = 'organization_id'`;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((r) => !r.ok).map((r) => r.table_name)).toEqual([]);
  });

  it("every table has a named lms_app policy and a named platform_access policy", async () => {
    const rows = await admin.$queryRaw<{ relname: string; app: boolean; platform: boolean }[]>`
      SELECT c.relname,
        EXISTS (SELECT 1 FROM pg_policies p WHERE p.tablename = c.relname AND 'lms_app' = ANY (p.roles)) AS app,
        EXISTS (SELECT 1 FROM pg_policies p WHERE p.tablename = c.relname AND p.policyname = 'platform_access'
                AND 'lms_platform' = ANY (p.roles)) AS platform
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      WHERE c.relkind = 'r' AND c.relname <> '_prisma_migrations'`;
    expect(rows.filter((r) => !r.app || !r.platform).map((r) => r.relname)).toEqual([]);
  });
});
