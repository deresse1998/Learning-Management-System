# Architecture decision records (ADRs)

Each file records one decision: the situation, what we chose, and what follows
from it. Decisions are never edited away; a later ADR can replace an earlier one
and says so at the top.

| # | Decision | Status |
| --- | --- | --- |
| [0001](0001-modular-monolith-stack.md) | One Next.js + PostgreSQL modular monolith | Accepted 2026-12-13 |
| [0002](0002-multi-tenant-isolation.md) | Shared database, organization id, Row-Level Security | Accepted 2026-12-13 |
| [0003](0003-scoped-rbac.md) | Roles granted at a scope, custom roles per organization | Accepted 2026-12-13 |
| [0004](0004-four-markets-mvp-first.md) | One platform for four markets, technical education MVP first | Accepted 2026-12-13 |
| [0005](0005-tutor-prototype-and-demo-content.md) | AI tutor stays a prototype; manufacturing content is demo only | Accepted 2026-12-13 |
| [0006](0006-delivery-workflow.md) | Small pull requests, tests before merge, nothing broken | Accepted 2026-12-13 |
| [0007](0007-app-at-repository-root.md) | Next.js app at the repository root | Accepted 2026-12-13 |
| [0008](0008-users-and-memberships.md) | Global users with per-organization memberships; Prisma 7 | Accepted 2026-12-13 |
| [0011](0011-instructor-first-plan-and-simple-sign-in.md) | Instructor-first build plan; simple built-in sign-in | Accepted 2026-12-17 |
| [0012](0012-course-files-on-local-disk.md) | Course files on the server's own disk, with a per-course file library | Proposed 2026-12-17 |

Template for a new ADR: copy any file, then fill in Status, Context, Decision,
Consequences.
