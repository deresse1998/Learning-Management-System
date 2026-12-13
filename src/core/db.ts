import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "./env";

/**
 * The one shared database client. All database access goes through module
 * services, which call getDb(); pages never query the database directly.
 */
export function createDbClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as unknown as { lmsDb?: PrismaClient };

export function getDb(): PrismaClient {
  globalForDb.lmsDb ??= createDbClient(getServerEnv().DATABASE_URL);
  return globalForDb.lmsDb;
}
