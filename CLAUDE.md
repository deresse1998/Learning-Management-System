# CLAUDE.md

Guidance for AI assistants working in this repository. Read this first, then
the files it points to.

@AGENTS.md

## Who you are working for

The owner is an instructor, not a full-time developer. Explain changes in plain
language, keep pull requests small, and never assume they will read code to
find out what changed.

## What this project is

A multi-tenant LMS for higher education, technical education, corporate
training and workforce development. The approved plan is
[docs/architecture.md](docs/architecture.md); every architectural decision is
an ADR in [docs/decisions/](docs/decisions/). Check [docs/progress.md](docs/progress.md)
for the current phase before starting work.

## Stack and layout

Next.js (App Router) + React + TypeScript, Tailwind CSS, PostgreSQL via Prisma,
Zod for input validation, Vitest and Playwright (with axe accessibility scans).
The app lives at the repository root (ADR 0007).

```
src/app/        pages and API routes (REST API under src/app/api/v1/)
src/core/       platform-wide code: db, env, tenant context, permissions, audit
src/modules/    one folder per LMS module (see src/modules/README.md)
src/lib/        small shared helpers
prisma/         schema.prisma, migrations, seed and demo data
standards/      course standards JSON (demo data and import format)
tests/e2e/      Playwright browser tests      tests/db/  database tests
docs/           architecture, ADRs, guides, progress, bugs
```

## Commands

```bash
npm run dev          # run the app at http://localhost:3000
npm run check        # lint + typecheck + unit tests (run before every PR)
npm run build        # production build
npm run test:e2e     # browser + accessibility tests (build first)
npm run test:db      # database tests (needs PostgreSQL, uses the *_test DB)
npm run db:migrate   # after editing prisma/schema.prisma
```

The full list of scripts is in README.md and `package.json`.

Setup details are in [docs/development.md](docs/development.md). CI
(`.github/workflows/ci.yml`) runs the same checks plus a migration drift check.
Prisma refuses `migrate reset` for AI agents: use a fresh empty database instead.

## Rules that must not be broken

1. **Tenant isolation.** Every tenant-owned record has an `organizationId`;
   queries go through the tenant context (Phase 2 step 3), never around it. Add a
   cross-organization isolation test for any new tenant data (ADR 0002).
2. **Small PRs, tests before merge.** One topic per pull request, CI green,
   tests added with the code (ADR 0006).
3. **Never break existing features.** If something moves, it keeps working.
4. **Document decisions.** A new architectural choice gets an ADR; update
   `docs/progress.md`, `docs/data-dictionary.md` and `docs/development.md`
   when what they describe changes.
5. **Ask before adding** a new framework, service, hosting provider or major
   dependency.
6. **Stay universal.** The pilot uses real Advanced Manufacturing courses, but
   nothing in the code may assume a particular subject, college or market
   (ADR 0005, ADR 0009).
7. **No real personal data or secrets.** Use made-up sample data; never commit
   `.env.local`, passwords or API keys.

## Conventions

- Mobile first and accessible (WCAG 2.2 AA); the e2e suite checks both.
- Never claim the app works offline, or that tenant isolation alone is user
  authorization, unless that has been built and tested.
- Module code calls other modules only through their `service.ts`.
- Validate every input with Zod.
- Prefer the simplest approach that works; avoid unnecessary libraries.
