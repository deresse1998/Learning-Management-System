/**
 * Creates or updates the app's restricted database login role, named by the
 * user and password in DATABASE_URL. Run with: npm run db:app-role
 * (uses DATABASE_ADMIN_URL, the migration user, to do it).
 *
 * The role:
 * - can log in, but is not a superuser and cannot bypass Row-Level Security;
 * - owns nothing and creates nothing;
 * - is NOINHERIT: it holds lms_app and lms_platform but gets their rights
 *   only by switching into them (withTenant / withPlatform).
 */
import type { PrismaClient } from "../src/generated/prisma/client";

const ROLE_NAME = /^[a-z_][a-z0-9_]{0,62}$/;

export function parseAppLogin(databaseUrl: string): { user: string; password: string } {
  const url = new URL(databaseUrl);
  const user = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  if (!ROLE_NAME.test(user)) {
    throw new Error(`App database user "${user}" must be lowercase letters, digits or _.`);
  }
  if (password.length < 12) {
    throw new Error("App database password must be at least 12 characters.");
  }
  return { user, password };
}

export async function ensureAppLoginRole(admin: PrismaClient, databaseUrl: string): Promise<string> {
  const { user, password } = parseAppLogin(databaseUrl);
  const [{ current }] = await admin.$queryRaw<{ current: string }[]>`SELECT current_user AS current`;
  if (current === user) {
    throw new Error("DATABASE_URL must use a different user than DATABASE_ADMIN_URL.");
  }
  const quotedPassword = `'${password.replaceAll("'", "''")}'`;
  const [{ exists }] = await admin.$queryRaw<{ exists: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = ${user}) AS exists`;
  if (exists) {
    // Only these may be changed later by a non-superuser admin; the start-up
    // check (assertSafeRuntimeRole) catches anything else that is unsafe.
    await admin.$executeRawUnsafe(`ALTER ROLE "${user}" WITH LOGIN NOINHERIT PASSWORD ${quotedPassword}`);
  } else {
    await admin.$executeRawUnsafe(
      `CREATE ROLE "${user}" WITH LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD ${quotedPassword}`,
    );
  }
  await admin.$executeRawUnsafe(`GRANT lms_app, lms_platform TO "${user}"`);
  return user;
}
