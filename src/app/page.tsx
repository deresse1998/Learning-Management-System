import { ButtonLink } from "@/components/ui";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-4 py-16 sm:px-6">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-muted-foreground">My Classroom</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Learning Management System</h1>
        <p className="text-lg text-muted-foreground">
          Courses, lessons, files and grades in one place, for instructors and their students.
        </p>
      </header>
      <div>
        <ButtonLink href="/login">Sign in</ButtonLink>
      </div>
    </main>
  );
}
