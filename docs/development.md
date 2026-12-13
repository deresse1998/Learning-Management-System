# Installation and development guide

How to run the LMS on your own computer and check that it works. (The full
Installation Guide grows with each phase; this covers Phase 2 step 1.)

## What you need once

1. **Node.js 22 or newer**: download the "LTS" installer from nodejs.org.
2. **Git**, and a copy of this repository (`git clone ...`).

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

`npm run check` runs lint, type check and unit tests together.

## Where things live

```
src/app/        pages and API routes (Next.js App Router)
src/app/api/v1/ REST API for mobile apps and integrations
src/core/       platform-wide code: tenant context, permissions, audit log (coming)
src/modules/    one folder per LMS module (coming phase by phase)
src/lib/        small shared helpers
tests/e2e/      Playwright browser tests
docs/           architecture, decisions, guides
```

## Settings and secrets

Copy `.env.example` to `.env.local` when a step needs settings. `.env.local` is
never committed. Phase 2 step 1 needs no settings.
