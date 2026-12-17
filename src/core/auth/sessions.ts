import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { MembershipStatus, UserStatus, type MembershipRole } from "@/generated/prisma/enums";
import { getDummyHash, verifyPassword } from "./password";

/**
 * Sign-in sessions, stored in the database. The browser cookie holds a long
 * random token; the database keeps only its SHA-256 hash.
 *
 * These functions take the database client as an argument so the database
 * tests can call them directly. Pages use ./current-user.ts instead.
 */
export const SESSION_DAYS = 14;

/** Who is signed in, and in which organization. Every service that reads or
 * changes tenant data takes one of these and filters by organizationId. */
export interface Viewer {
  userId: string;
  organizationId: string;
  role: MembershipRole;
  email: string;
  firstName: string;
  lastName: string;
  organizationName: string;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface SignInTarget {
  userId: string;
  organizationId: string;
  role: MembershipRole;
}

/**
 * Checks an email and password. Returns the user and the organization they
 * will work in, or null. The answer is the same whether the email or the
 * password was wrong, so the sign-in page never reveals who has an account.
 */
export async function checkCredentials(
  db: PrismaClient,
  email: string,
  password: string,
): Promise<SignInTarget | null> {
  const user = await db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: {
      id: true,
      status: true,
      passwordHash: true,
      memberships: {
        where: { status: MembershipStatus.ACTIVE, organization: { status: "ACTIVE" } },
        orderBy: { createdAt: "asc" },
        select: { organizationId: true, role: true },
        take: 1,
      },
    },
  });
  if (!user?.passwordHash) {
    await verifyPassword(password, await getDummyHash());
    return null;
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok || user.status !== UserStatus.ACTIVE || user.memberships.length === 0) return null;
  const [membership] = user.memberships;
  return { userId: user.id, organizationId: membership.organizationId, role: membership.role };
}

/** Starts a session and returns the token for the cookie. */
export async function createSession(
  db: PrismaClient,
  target: SignInTarget,
  now = new Date(),
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({
    data: { tokenHash: hashToken(token), userId: target.userId, organizationId: target.organizationId, expiresAt },
  });
  return { token, expiresAt };
}

/**
 * Turns a cookie token into a Viewer, or null when the session is unknown,
 * expired, or the person or their membership has since been deactivated.
 */
export async function findViewer(db: PrismaClient, token: string, now = new Date()): Promise<Viewer | null> {
  if (!token || token.length > 200) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      organizationId: true,
      organization: { select: { name: true, status: true } },
      user: {
        select: {
          id: true,
          email: true,
          status: true,
          profile: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
  if (!session || session.expiresAt <= now) return null;
  if (session.user.status !== UserStatus.ACTIVE || session.organization.status !== "ACTIVE") return null;
  const membership = await db.membership.findUnique({
    where: { organizationId_userId: { organizationId: session.organizationId, userId: session.user.id } },
    select: { status: true, role: true },
  });
  if (membership?.status !== MembershipStatus.ACTIVE) return null;
  return {
    userId: session.user.id,
    organizationId: session.organizationId,
    role: membership.role,
    email: session.user.email,
    firstName: session.user.profile?.firstName ?? "",
    lastName: session.user.profile?.lastName ?? "",
    organizationName: session.organization.name,
  };
}

export async function deleteSession(db: PrismaClient, token: string): Promise<void> {
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

/** Removes sessions that ran out, so the table stays small. */
export async function deleteExpiredSessions(db: PrismaClient, now = new Date()): Promise<number> {
  const { count } = await db.session.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}

export function canTeach(viewer: Pick<Viewer, "role">): boolean {
  return viewer.role === "INSTRUCTOR" || viewer.role === "ADMIN";
}
