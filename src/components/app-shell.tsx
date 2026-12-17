import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import type { Viewer } from "@/core/auth/sessions";
import { cn } from "@/lib/utils";

/**
 * The frame around every instructor screen: a side menu (it moves above the
 * page on a phone) and the page itself. Only working destinations appear in
 * the menu; more are added as each build step lands.
 */
const NAV = [
  { href: "/dashboard", label: "Dashboard", key: "dashboard" },
  { href: "/courses", label: "Courses", key: "courses" },
] as const;

export type NavKey = (typeof NAV)[number]["key"];

export function InstructorShell({ viewer, current, children }: { viewer: Viewer; current: NavKey; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <nav aria-label="Main menu" className="flex flex-col gap-1 bg-panel p-4 text-panel-foreground md:w-60 md:shrink-0">
        <Link href="/dashboard" className="px-3 pb-3 pt-1 text-xl font-bold">
          My Classroom
        </Link>
        <ul className="flex flex-wrap gap-1 md:flex-col">
          {NAV.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={item.key === current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-background/60",
                  item.key === current && "bg-background font-bold text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <SignOutBlock viewer={viewer} className="mt-3 md:mt-auto" />
      </nav>
      <main className="flex min-w-0 flex-1 flex-col gap-7 px-4 py-7 sm:px-8 lg:px-11">{children}</main>
    </div>
  );
}

export function StudentShell({ viewer, children }: { viewer: Viewer; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-panel px-4 py-3 text-panel-foreground sm:px-8">
        <Link href="/learn" className="text-xl font-bold">
          My Classroom
        </Link>
        <SignOutBlock viewer={viewer} inline />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-7 px-4 py-7 sm:px-8">{children}</main>
    </div>
  );
}

function SignOutBlock({ viewer, className, inline }: { viewer: Viewer; className?: string; inline?: boolean }) {
  const name = `${viewer.firstName} ${viewer.lastName}`.trim() || viewer.email;
  return (
    <div className={cn("flex gap-2 px-3 text-sm", inline ? "items-center" : "flex-col", className)}>
      <span>
        Signed in as <strong>{name}</strong>
      </span>
      <form action={signOut}>
        <button type="submit" className="min-h-11 font-semibold underline underline-offset-4">
          Sign out
        </button>
      </form>
    </div>
  );
}
