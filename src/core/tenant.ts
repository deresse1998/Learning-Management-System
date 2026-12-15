import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { ensureSafeRoleIfRequired, getDb } from "./db";

/**
 * Tenant context: how code reads and writes ONE organization's data
 * (docs/decisions/0009-row-level-security.md).
 *
 * Inside the callback the database itself hides every other organization's
 * rows and refuses writes into them, even if the code forgets a filter.
 *
 * - Requests from people use withOrganizationMember: the organization comes
 *   from the person's verified, active membership, never from a URL or form.
 * - withTenant is the lower-level building block, for trusted background work
 *   that already knows the organization (for example a scheduled reminder job).
 *   Pages and API routes may not import it (enforced by ESLint).
 */

const RAW_SQL_METHODS = new Set([
  "$executeRaw",
  "$executeRawUnsafe",
  "$queryRaw",
  "$queryRawUnsafe",
  "$runCommandRaw",
]);

/** The database client given to code inside a tenant context: no raw SQL. */
export type TenantTx = Omit<
  PrismaClient,
  | "$connect"
  | "$disconnect"
  | "$on"
  | "$transaction"
  | "$extends"
  | "$executeRaw"
  | "$executeRawUnsafe"
  | "$queryRaw"
  | "$queryRawUnsafe"
>;

export class TenantAccessError extends Error {
  constructor(message = "You do not have access to this organization.") {
    super(message);
    this.name = "TenantAccessError";
  }
}

const idSchema = z.uuid({ error: "must be a valid id" });

/**
 * Raw SQL could change the organization setting mid-transaction, so it is
 * removed from the client that tenant code receives.
 */
function withoutRawSql(tx: object): TenantTx {
  return new Proxy(tx, {
    get(target, prop) {
      if (typeof prop === "string" && RAW_SQL_METHODS.has(prop)) {
        throw new TenantAccessError(`Raw SQL (${prop}) is not allowed inside a tenant context.`);
      }
      const value = (target as Record<string | symbol, unknown>)[prop];
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as TenantTx;
}

type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

async function enterTenant(tx: Tx, organizationId: string) {
  // Both settings last only until this transaction ends (commit or rollback).
  await tx.$queryRaw`SELECT set_config('app.organization_id', ${organizationId}, true)`;
  await tx.$executeRawUnsafe("SET LOCAL ROLE lms_app");
}

/** Runs work as one organization. The organization id must already be trusted. */
export async function withTenant<T>(
  organizationId: string,
  work: (tx: TenantTx) => Promise<T>,
  db: PrismaClient = getDb(),
): Promise<T> {
  const parsed = idSchema.safeParse(organizationId);
  if (!parsed.success) throw new TenantAccessError("organizationId must be a valid id");
  const id = parsed.data;
  await ensureSafeRoleIfRequired(db);
  return db.$transaction(async (tx) => {
    await enterTenant(tx, id);
    return work(withoutRawSql(tx));
  });
}

/**
 * Runs work as one organization on behalf of a person, after checking in the
 * same transaction that the person is an active member of an active
 * organization and an active user. Otherwise throws TenantAccessError and
 * nothing runs.
 *
 * The userId must come from the signed-in session (Phase 2 step 4).
 */
export async function withOrganizationMember<T>(
  member: { userId: string; organizationId: string },
  work: (tx: TenantTx) => Promise<T>,
  db: PrismaClient = getDb(),
): Promise<T> {
  const userId = idSchema.safeParse(member.userId);
  const organizationId = idSchema.safeParse(member.organizationId);
  if (!userId.success || !organizationId.success) throw new TenantAccessError();
  await ensureSafeRoleIfRequired(db);
  return db.$transaction(async (tx) => {
    await enterTenant(tx, organizationId.data);
    const membership = await tx.membership.findFirst({
      where: {
        userId: userId.data,
        status: "ACTIVE",
        user: { status: "ACTIVE" },
        organization: { status: "ACTIVE" },
      },
      select: { id: true },
    });
    if (!membership) throw new TenantAccessError();
    return work(withoutRawSql(tx));
  });
}
