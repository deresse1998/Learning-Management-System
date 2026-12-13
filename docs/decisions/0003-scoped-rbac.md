# 0003. Roles granted at a scope, custom roles per organization

Status: Accepted 2026-12-13 (approved by the owner)

## Context

The spec lists 3 platform roles and 10 organization roles, allows custom roles,
multiple roles per user, and permissions scoped by organization, department,
course and resource.

## Decision

- **Permissions** are fixed building blocks defined in code (for example
  `course.edit`, `grade.view.any`).
- **Roles** are named bundles of permissions. Built-in roles ship with every
  organization; organizations can add custom roles but can only grant
  permissions their admins hold.
- **UserRoles** grant a role at a scope: organization, department, course or
  section. A user may hold several.
- Every route and server action declares the permission it needs; one shared
  guard checks it; the default is deny.
- Platform staff enter an organization only through a logged support-access
  session that the organization can see.

## Consequences

- The permission matrix in `docs/architecture.md` (section 5) becomes a seed
  file the code reads, so documentation and code cannot drift apart.
- Authorization tests are generated from the matrix.
