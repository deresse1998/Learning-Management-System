import type { PrismaClient } from "@/generated/prisma/client";
import { ensureSafeRoleIfRequired, getDb } from "./db";

/**
 * Platform context: work that must cross organizations, such as finding a user
 * by email at sign-in, platform administration, or loading demo data.
 * Runs as the lms_platform database role, whose access is explicit and named
 * in the policies (platform_access). Only src/core/ may import this file
 * (enforced by ESLint); organization features use src/core/tenant.ts.
 */
export type PlatformTx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

export async function withPlatform<T>(
  work: (tx: PlatformTx) => Promise<T>,
  db: PrismaClient = getDb(),
): Promise<T> {
  await ensureSafeRoleIfRequired(db);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('app.organization_id', '', true)`;
    await tx.$executeRawUnsafe("SET LOCAL ROLE lms_platform");
    return work(tx);
  });
}
