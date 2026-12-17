import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer, homePathFor } from "@/core/auth/current-user";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in · Learning Management System" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <Suspense fallback={null}>
        <SendHomeIfSignedIn />
      </Suspense>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">My Classroom</p>
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-muted-foreground">Instructors and students use the same page.</p>
      </div>
      <SignInForm />
    </main>
  );
}

async function SendHomeIfSignedIn() {
  const viewer = await getViewer();
  if (viewer) redirect(homePathFor(viewer));
  return null;
}
