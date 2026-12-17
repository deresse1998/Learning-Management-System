import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/core/db";
import { canTeach, createSession, deleteSession, findViewer, type SignInTarget, type Viewer } from "./sessions";

/**
 * The one place pages and server actions read the signed-in person.
 * Every page that shows private data calls requireViewer() or
 * requireInstructor(); being signed in is checked on every request.
 */
const COOKIE_NAME = "lms_session";

async function readToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_NAME)?.value;
}

export async function getViewer(): Promise<Viewer | null> {
  const token = await readToken();
  // Checking whether the session has expired reads the clock. io() tells
  // Next.js to do that at request time, never while prerendering a page.
  await io();
  return token ? findViewer(getDb(), token) : null;
}

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

/** Instructors and admins only; students are sent to their own portal. */
export async function requireInstructor(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!canTeach(viewer)) redirect("/learn");
  return viewer;
}

export function homePathFor(viewer: Pick<Viewer, "role">): string {
  return canTeach(viewer) ? "/dashboard" : "/learn";
}

export async function startSession(target: SignInTarget): Promise<void> {
  const { token, expiresAt } = await createSession(getDb(), target);
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const token = await readToken();
  if (token) await deleteSession(getDb(), token);
  (await cookies()).delete(COOKIE_NAME);
}
