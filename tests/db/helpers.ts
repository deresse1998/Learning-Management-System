import { createDbClient } from "@/core/db";

/**
 * Database tests run against a separate test database and wipe it between
 * tests. To protect real data, they refuse to run unless the database name
 * ends in "_test".
 */
export function createTestDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL to a test database (name ending in _test).");
  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to run database tests on "${name}": its name must end in _test.`);
  }
  return createDbClient(url);
}

export type TestDb = ReturnType<typeof createTestDb>;

export async function wipe(db: TestDb) {
  await db.$executeRawUnsafe(
    'TRUNCATE "memberships", "user_profiles", "users", "campuses", "departments", "organization_settings", "organizations" CASCADE',
  );
}

let counter = 0;
export async function makeOrg(db: TestDb, label = "org") {
  counter += 1;
  return db.organization.create({
    data: { slug: `${label}-${counter}`, name: `Test ${label} ${counter}`, settings: { create: {} } },
  });
}
