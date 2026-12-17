import type { PrismaClient } from "@/generated/prisma/client";
import { createDbClient } from "@/core/db";
import { withPlatform } from "@/core/platform-db";

/**
 * Database tests use two connections to a database whose name ends in _test
 * (they wipe it, so they refuse any other name):
 * - DATABASE_URL: the app's restricted login role, as in production;
 * - DATABASE_ADMIN_URL: the migration user, only to wipe tables between tests.
 */
function requireTestUrl(name: "DATABASE_URL" | "DATABASE_ADMIN_URL"): string {
  const url = process.env[name];
  if (!url) throw new Error(`Set TEST_${name} (database name ending in _test).`);
  const db = new URL(url).pathname.replace(/^\//, "");
  if (!db.endsWith("_test")) {
    throw new Error(`Refusing to run database tests on "${db}": its name must end in _test.`);
  }
  return url;
}

/** A client that connects as the app's restricted login role. */
export function createTestDb(options?: { maxConnections?: number }): PrismaClient {
  return createDbClient(requireTestUrl("DATABASE_URL"), options);
}

export function createAdminDb(): PrismaClient {
  return createDbClient(requireTestUrl("DATABASE_ADMIN_URL"));
}

/**
 * Wraps a client so each model call runs as platform work (withPlatform).
 * Used for test fixtures that span organizations.
 */
export function asPlatform(db: PrismaClient): PrismaClient {
  return new Proxy(db, {
    get(target, model) {
      const value = (target as unknown as Record<string | symbol, unknown>)[model];
      if (typeof model !== "string" || model.startsWith("$") || typeof value !== "object" || !value) {
        return typeof value === "function" ? value.bind(target) : value;
      }
      return new Proxy(value, {
        get(_delegate, method) {
          return (...args: unknown[]) =>
            withPlatform((tx) => {
              const delegate = (tx as unknown as Record<string, Record<string | symbol, (...a: unknown[]) => unknown>>)[model]!;
              return Promise.resolve(delegate[method]!(...args));
            }, target);
        },
      });
    },
  });
}

export async function wipe(admin: PrismaClient) {
  await admin.$executeRawUnsafe(
    'TRUNCATE "memberships", "user_profiles", "users", "campuses", "departments", "organization_settings", "organizations" CASCADE',
  );
}

let counter = 0;
export async function makeOrg(db: PrismaClient, label = "org") {
  counter += 1;
  return db.organization.create({
    data: { slug: `${label}-${counter}`, name: `Test ${label} ${counter}`, settings: { create: {} } },
  });
}
