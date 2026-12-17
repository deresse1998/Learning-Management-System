import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentShell } from "@/components/app-shell";
import { ButtonLink, Card } from "@/components/ui";
import { requireViewer } from "@/core/auth/current-user";
import { canTeach } from "@/core/auth/sessions";

export const metadata: Metadata = { title: "My learning · Learning Management System" };

export default function LearnPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading…</p>}>
      <Learn />
    </Suspense>
  );
}

async function Learn() {
  const viewer = await requireViewer();
  return (
    <StudentShell viewer={viewer}>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {viewer.firstName ? `Welcome, ${viewer.firstName}` : "Welcome"}
      </h1>
      <Card className="flex flex-col items-start gap-3">
        <h2 className="text-lg font-semibold">No courses yet</h2>
        <p className="text-muted-foreground">
          When your instructor enrolls you in a course, it will appear here with your lessons and progress.
        </p>
        {canTeach(viewer) && <ButtonLink href="/dashboard">Go to the instructor dashboard</ButtonLink>}
      </Card>
    </StudentShell>
  );
}
