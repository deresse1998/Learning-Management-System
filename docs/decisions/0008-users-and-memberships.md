# 0008. Global users with per-organization memberships; Prisma 7 with the pg adapter

Status: Accepted 2026-12-13 (Phase 2 step 2)

## Context

People can belong to more than one organization: an adjunct instructor teaches
at two colleges, an apprentice is enrolled at a college and employed by a
company. Each organization must still see only its own people and records.

## Decision

- **users** holds the login identity (email, status), one row per person.
- **memberships** links a user to an organization, with that organization's
  status, department, campus and student or employee number. Everything an
  organization knows about a person hangs off its membership.
- Organizations find people only through their own memberships; from step 3,
  Row-Level Security enforces that in the database.
- Prisma ORM 7 (the current stable release) with its PostgreSQL driver adapter
  (`@prisma/adapter-pg`). The generated client lives in `src/generated/` and is
  rebuilt by `npm install`; it is not committed.
- Rules Prisma cannot express (lowercase emails, slug and color formats) are
  CHECK constraints written into the migration SQL.

## Consequences

- One login works for every organization a person belongs to; a later step adds
  an organization switcher.
- Deactivating a membership removes access to one organization; deactivating a
  user blocks login everywhere.
- Profile details (name, phone) are shared by the person's organizations. If an
  organization later needs private per-organization details, they go on the
  membership, not the profile.
