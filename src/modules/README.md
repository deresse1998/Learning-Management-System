# Modules

One folder per LMS module (organizations, users, courses, assessments, and so
on), added phase by phase. Each module folder holds:

- `service.ts`: the module's business functions. Other modules call only these.
- `schema.ts`: Zod rules for the module's inputs.
- `ui/`: the module's screens and components.
- `*.test.ts`: the module's tests, including cross-organization isolation tests.

Services read and write an organization's data only inside
`withTenant(organizationId, (tx) => ...)` from `src/core/tenant.ts`, never
through `getDb()` directly. The database then hides other organizations' rows
(ADR 0009).

See `docs/architecture.md` (section 3) and `docs/decisions/0001-modular-monolith-stack.md`.
