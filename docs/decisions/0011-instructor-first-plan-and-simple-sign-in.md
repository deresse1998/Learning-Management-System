# 0011. Instructor-first build plan and simple built-in sign-in

Status: Accepted 2026-12-17 (approved by the owner). Replaces the phase order in
ADR 0004 and docs/progress.md; the other ADRs still apply.

## Context

After the platform foundation, the site still could not do anything an
instructor needs. The owner asked for a practical, Moodle-like LMS they can use
with their own classes first, before more enterprise work (row-level security,
multi-college features, AI).

## Decision

- **Build order**, each step usable on its own:
  1. sign-in, instructor dashboard, courses;
  2. modules, topics, lessons and real file uploads;
  3. student accounts, enrollment and the student portal;
  4. assignments and the gradebook;
  5. quizzes and exams;
  6. attendance, practical assessments and course completion.
  Outcome tagging, Office previews, email, more colleges and the local AI tutor
  come after step 6.
- **Sign-in is built in**, with no new library or outside service: email and
  password, passwords stored as scrypt hashes (Node.js built-in), sessions in
  the `sessions` table with only a SHA-256 hash of the cookie token. Five wrong
  passwords lock an email for 15 minutes (in memory). Auth.js can still replace
  this later.
- **Roles** live on the membership: ADMIN, INSTRUCTOR, STUDENT. Instructors
  manage the courses they teach; admins manage every course in their
  organization; students never reach instructor pages.
- **Tenant isolation stays** as application rules: every query filters by the
  signed-in organization, links include `organization_id`, and every new table
  gets a cross-organization test. Row-Level Security (PR #11) is paused, not
  dropped.

## Consequences

- Each step ships as small pull requests with tests, and the owner tries it
  before the next step starts.
- Being signed in and having the right role is checked on every page and
  action; tenant isolation alone is still not treated as authorization.
