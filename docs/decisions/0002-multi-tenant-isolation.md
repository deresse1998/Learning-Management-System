# 0002. Shared database, organization id, Row-Level Security

Status: Accepted 2026-12-13 (approved by the owner)

## Context

Many organizations (colleges, companies, training centers) share one platform.
One organization must never see another's users, courses, grades, documents or
reports (approved requirement 2). Some enterprise customers may want their own
deployment.

## Decision

Three layers of isolation:

1. **App layer**: the request guard sets the user's organization in a tenant
   context; services refuse to run without it.
2. **Database layer**: every tenant table has `organization_id`, and PostgreSQL
   Row-Level Security policies allow only rows of the current organization.
3. **Constraint layer**: composite foreign keys such as
   `(organization_id, course_id)` make cross-organization links impossible.

Platform-level tables (platform admins, plans, the global permission list) are
the only tables without `organization_id`.

Dedicated deployments use the same code and migrations pointed at a separate
database and storage.

## Consequences

- A bug in one service still cannot leak another organization's rows.
- Every module ships automated cross-tenant tests (org A tries to read and
  change org B data; the test passes only if that fails).
- Database migrations must add RLS policies for every new tenant table; a test
  checks that no tenant table is missing one.
