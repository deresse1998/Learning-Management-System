"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/core/db";
import { clearFailures, isLockedOut, recordFailure } from "@/core/auth/attempts";
import { endSession, homePathFor, startSession } from "@/core/auth/current-user";
import { checkCredentials } from "@/core/auth/sessions";
import { PASSWORD_MAX_LENGTH } from "@/core/auth/password";

export type SignInState = { error?: string; email?: string } | undefined;

const signInSchema = z.object({
  email: z.email("Enter your email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX_LENGTH),
});

const WRONG = "That email and password do not match an active account.";

export async function signIn(_state: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  const email = String(formData.get("email") ?? "").trim();
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? WRONG, email };
  if (isLockedOut(parsed.data.email)) {
    return { error: "Too many tries. Wait 15 minutes, then sign in again.", email };
  }
  const target = await checkCredentials(getDb(), parsed.data.email, parsed.data.password);
  if (!target) {
    recordFailure(parsed.data.email);
    return { error: WRONG, email };
  }
  clearFailures(parsed.data.email);
  await startSession(target);
  redirect(homePathFor(target));
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/login");
}
