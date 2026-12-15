# 0009. Row-Level Security, database roles and the tenant context

Status: Accepted 2026-12-15 (Phase 2 step 3), revised after the owner's review of PR #11

## Context

ADR 0002 promised three layers of tenant isolation. Step 2 delivered the
constraint layer (composite foreign keys). This step adds the database layer,
so that a forgotten filter in app code still cannot show or change another
organization's data, and separates organization work from platform work.

Tenant isolation is not the same as authorization. It stops one organization
from reaching another organization's data. It does not decide what a person
may do inside their own organization (for example, a student editing grades).
That is role-based permission checking, built in Phase 2 step 5.

## Decision

### Database roles

| Role | Can log in | What it may do |
| --- | --- | --- |
| Migration user (`DATABASE_ADMIN_URL`) | Yes | Owns the tables and runs migrations. Never used by the running app. Even it is limited by Row-Level Security (FORCE), unless it is a PostgreSQL superuser. |
| App login role (`DATABASE_URL`, made by `npm run db:app-role`) | Yes | Not a superuser, cannot bypass Row-Level Security, owns nothing, and is NOINHERIT: it has no table rights until it switches into one of the two roles below. |
| `lms_app` | No | Organization work: only the current organization's rows. |
| `lms_platform` | No | Platform work across organizations, through policies named `platform_access`. |

### Contexts in code

- `withOrganizationMember({ userId, organizationId }, work)` in
  `src/core/tenant.ts`: for requests from people. In one transaction it sets
  the organization, switches to `lms_app`, and checks that the person is an
  active user with an active membership in an active organization. Otherwise
  it throws `TenantAccessError` and nothing runs.
- `withTenant(organizationId, work)`: the same without the membership check,
  for trusted background work that already knows the organization. Pages and
  API routes may not import it (ESLint).
- `withPlatform(work)` in `src/core/platform-db.ts`: switches to
  `lms_platform`. Only `src/core/` may import it (ESLint).
- Code inside a tenant context gets a client without raw SQL, so it cannot
  change the organization setting.
- The organization setting and role last only until the transaction ends
  (commit or rollback), so a pooled connection never carries them into the
  next request.
- In production, the app refuses to query the database if its login role is a
  superuser, can bypass Row-Level Security, inherits rights, or owns tables.

### Policies

Row-Level Security is enabled and forced on every table. Each table has an
`organization_isolation` policy for `lms_app` and a `platform_access` policy
for `lms_platform`. With no organization set, `lms_app` sees nothing.

## What is protected now, and what comes later

| Protection | Status |
| --- | --- |
| Another organization's rows hidden and unwritable in organization work | Done in PR #11 (Row-Level Security) |
| Cross-organization links impossible | Done in PR #5 (composite foreign keys) |
| App login role cannot bypass Row-Level Security; checked at start-up in production | Done in PR #11 |
| Plain queries outside a context fail instead of running unrestricted | Done in PR #11 (NOINHERIT login role) |
| Platform work separated into its own role and named policies | Done in PR #11 |
| Organization chosen only after checking an active membership | Done in PR #11 (`withOrganizationMember`) |
| Every table, including future ones, must have Row-Level Security and both policies | Done in PR #11 (database tests fail otherwise) |
| The user id comes from a verified, signed-in session, never from a URL or form | Phase 2 step 4 (login) |
| What each person may do inside their organization (roles and permissions) | Phase 2 step 5 |
| Audit log of platform access and sensitive changes | Phase 2 step 7 |

## Consequences

- The migration creates `lms_app` and `lms_platform`, so the migration user
  needs permission to create roles (true for local Docker, CI, and the managed
  PostgreSQL hosts we will compare in Phase 9). Each environment runs
  `npm run db:app-role` once to create its app login role.
- New tables must get Row-Level Security and both policies in the same
  migration, or the database tests fail.
- Each organization request runs in a short transaction, which is normal for
  this kind of app.
