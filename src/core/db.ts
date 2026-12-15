import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "./env";

/**
 * Database connections (docs/decisions/0009-row-level-security.md).
 *
 * The app connects with a restricted login role that has NO table rights of
 * its own. Every query must run inside one of:
 *   - withTenant / withOrganizationMember (src/core/tenant.ts): one organization
 *   - withPlatform (src/core/platform-db.ts): platform work across organizations
 * A query made directly on getDb() fails with "permission denied".
 *
 * Only src/core/ may import this file (enforced by ESLint).
 */
export function createDbClient(connectionString: string, options: { maxConnections?: number } = {}): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: options.maxConnections }),
  });
}

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as unknown as { lmsDb?: PrismaClient };

export function getDb(): PrismaClient {
  globalForDb.lmsDb ??= createDbClient(getServerEnv().DATABASE_URL);
  return globalForDb.lmsDb;
}

export interface RuntimeRoleReport {
  role: string;
  superuser: boolean;
  bypassesRowLevelSecurity: boolean;
  inheritsRights: boolean;
  ownsTables: number;
}

/** Describes the login role a client connects with. */
export async function inspectRuntimeRole(db: PrismaClient): Promise<RuntimeRoleReport> {
  const [row] = await db.$queryRaw<
    { role: string; superuser: boolean; bypass: boolean; inherit: boolean; owned: bigint }[]
  >`
    SELECT r.rolname AS role, r.rolsuper AS superuser, r.rolbypassrls AS bypass,
           r.rolinherit AS inherit,
           (SELECT count(*) FROM pg_tables t
             WHERE t.schemaname = 'public' AND t.tableowner = r.rolname) AS owned
    FROM pg_roles r WHERE r.rolname = current_user`;
  if (!row) throw new Error("Could not read the database role.");
  return {
    role: row.role,
    superuser: row.superuser,
    bypassesRowLevelSecurity: row.bypass,
    inheritsRights: row.inherit,
    ownsTables: Number(row.owned),
  };
}

/** Throws unless the connection's role can never get around Row-Level Security. */
export async function assertSafeRuntimeRole(db: PrismaClient): Promise<void> {
  const r = await inspectRuntimeRole(db);
  const problems = [
    r.superuser && "is a superuser",
    r.bypassesRowLevelSecurity && "has BYPASSRLS",
    r.inheritsRights && "inherits table rights (must be NOINHERIT)",
    r.ownsTables > 0 && `owns ${r.ownsTables} table(s)`,
  ].filter(Boolean);
  if (problems.length > 0) {
    throw new Error(
      `Unsafe database role "${r.role}": ${problems.join(", ")}. ` +
        "Connect the app with the restricted role made by `npm run db:app-role`.",
    );
  }
}

const checkedClients = new WeakSet<PrismaClient>();

/**
 * In production (or when LMS_REQUIRE_SAFE_DB_ROLE=1), refuse to run any query
 * until the connection role has passed assertSafeRuntimeRole once.
 */
export async function ensureSafeRoleIfRequired(db: PrismaClient): Promise<void> {
  const required =
    process.env.NODE_ENV === "production" || process.env.LMS_REQUIRE_SAFE_DB_ROLE === "1";
  if (!required || checkedClients.has(db)) return;
  await assertSafeRuntimeRole(db);
  checkedClients.add(db);
}
