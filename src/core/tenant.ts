import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { getDb } from "./db";

/**
 * Tenant context: the one way module services read and write an
 * organization's data (docs/decisions/0009-row-level-security.md).
 *
 *   await withTenant(organizationId, (tx) => tx.department.findMany());
 *
 * Inside the callback the database itself hides every other organization's
 * rows and refuses writes into them, even if the code forgets a filter.
 * Outside it, use getDb() only in platform code that must work across
 * organizations (sign-in lookups, platform admin, seeds).
 */

/** The database client passed to code running inside withTenant. */
export type TenantTx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends"
>;

const organizationIdSchema = z.uuid({ error: "organizationId must be a valid id" });

export async function withTenant<T>(
  organizationId: string,
  work: (tx: TenantTx) => Promise<T>,
  db: PrismaClient = getDb(),
): Promise<T> {
  const id = organizationIdSchema.parse(organizationId);
  return db.$transaction(async (tx) => {
    // Both settings last only until this transaction ends.
    await tx.$queryRaw`SELECT set_config('app.organization_id', ${id}, true)`;
    await tx.$executeRawUnsafe("SET LOCAL ROLE lms_app");
    return work(tx);
  });
}
