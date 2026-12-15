# Installation and development guide

How to run the LMS on your own computer and check that it works. (The full
Installation Guide grows with each phase; this covers Phase 2 steps 1 to 3.)

## What you need once

1. **Node.js 22 or newer**: download the "LTS" installer from nodejs.org.
2. **Git**, and a copy of this repository (`git clone ...`).

## Set up the database (once)

The app stores everything in PostgreSQL 16. The easiest way to run it locally
is Docker Desktop (free for education and small use):

```bash
docker compose up -d                  # starts PostgreSQL in the background
cp .env.example .env.local            # database settings for your computer
npm install                           # also prepares the database client
npm run db:deploy                     # creates the tables and security rules
npm run db:app-role                   # creates the app's restricted database login
npm run db:seed                       # loads made-up demo organizations and users
```

The app uses two database logins (ADR 0010): `DATABASE_ADMIN_URL` owns the
tables and runs migrations; `DATABASE_URL` is the restricted login the app
uses, which cannot get around the organization security rules.

Without Docker, install PostgreSQL 16 (the database user needs permission to
create roles, because the migrations create the restricted `lms_app` role), create two databases (`lms_dev` and
`lms_test`), and put their addresses in `.env.local` as shown in `.env.example`.

| Command | What it does |
| --- | --- |
| `npm run db:deploy` | Applies any new migrations to your database |
| `npm run db:migrate` | For developers: after editing `prisma/schema.prisma`, creates a new migration |
| `npm run db:app-role` | Creates or updates the app's restricted login (safe to run again) |
| `npm run db:seed` | Loads the demo data (safe to run again) |
| `npm run db:studio` | Opens a browser view of the database tables |

## Run the app

Open a terminal in the repository folder, then:

```bash
npm install        # first time, and after anyone changes package.json
npm run dev        # starts the app at http://localhost:3000
```

Leave it running and open http://localhost:3000 in a browser. Changes to files
under `src/` appear in the browser right away. Press Ctrl+C to stop.

## Check your work (the same checks GitHub runs on every pull request)

| Command | What it checks |
| --- | --- |
| `npm run lint` | Code style and common mistakes |
| `npm run typecheck` | TypeScript types |
| `npm run test` | Unit tests (Vitest), files ending in `.test.ts` under `src/` |
| `npm run build` | The production build succeeds |
| `npx playwright install chromium` | One time: downloads the test browser |
| `npm run test:e2e` | Browser tests on a phone and a desktop screen, including WCAG 2.2 AA accessibility scans, against the production build (run `npm run build` first) |

| `npm run test:db` | Database tests (tables, rules, Row-Level Security, cross-organization protection) against the `_test` database; needs PostgreSQL running |

`npm run check` runs lint, type check and unit tests together.

## Where things live

```
prisma/         database schema, migrations and demo seed data
src/app/        pages and API routes (Next.js App Router)
src/app/api/v1/ REST API for mobile apps and integrations
src/core/       platform-wide code: tenant context, permissions, audit log (coming)
src/modules/    one folder per LMS module (coming phase by phase)
src/lib/        small shared helpers
tests/e2e/      Playwright browser tests
docs/           architecture, decisions, guides
```

## Settings and secrets

Copy `.env.example` to `.env.local`. `.env.local` is never committed. The
passwords in `.env.example` are for a database on your own computer only.
