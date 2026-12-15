# 0009. Row-Level Security and the tenant context

Status: Accepted 2026-12-15 (Phase 2 step 3)

## Context

ADR 0002 promised three layers of tenant isolation. Step 2 delivered the
constraint layer (composite foreign keys). This step adds the database layer,
so that a forgotten filter in app code still cannot show or change another
organization's data.

## Decision

- Every table has PostgreSQL Row-Level Security turned on with a policy:
  - Organization tables (`organizations`, `organization_settings`,
    `departments`, `campuses`, `memberships`) show and accept only rows whose
    organization is the current one.
  - `users` and `user_profiles` show only people who are members of the
    current organization. Creating users is not allowed from inside an
    organization; that is platform work (sign-up and invitations, step 4).
- Module services work on an organization's data only through
  `withTenant(organizationId, work)` in `src/core/tenant.ts`. It opens a
  transaction, sets `app.organization_id`, and switches to the restricted
  `lms_app` role, which the policies apply to. Both settings end with the
  transaction, so they cannot leak into the next request.
- With no organization set, the policies match nothing: deny by default.
- Platform code that must work across organizations (sign-in lookups, platform
  administration, migrations, demo seed) uses the owner connection from
  `getDb()`, which is not limited by the policies. This code stays in
  `src/core/` and is reviewed with extra care.
- A database test fails if any table is missing Row-Level Security or a policy,
  so a new table cannot be added unprotected.

## Consequences

- The migration creates the `lms_app` role, so the database user that runs
  migrations needs permission to create roles (true for local Docker, CI and
  the managed PostgreSQL hosts we will compare in Phase 9).
- Module code must not call `getDb()` directly; step 5 (permissions) will add
  an automated check for this.
- Each organization request runs in a short transaction, which is normal for
  this kind of app.
