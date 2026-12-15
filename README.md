# Learning Management System

A multi-organization learning management system (LMS) for four kinds of
learning: higher education, technical education, corporate training and
workforce development. Each organization (a college, a company, a training
center) gets its own private space, branding, courses and users, all in one app.

## What the first pilot includes

The first pilot runs with real Advanced Manufacturing and Industrial Systems
Technology classes. It includes:

- **Accounts and roles**: student, instructor, department administrator and
  LMS administrator, scoped by organization, department and campus.
- **Courses**: video and document lessons, and enrollment.
- **Assignments**: instructions, student submissions and feedback.
- **Quizzes and examinations**.
- **Grading**: automatic grading and instructor grading.
- **Gradebook** and **progress tracking**.
- **Attendance**.
- **Laboratory (hands-on) assessments**.
- **Competency tracking with instructor sign-offs**, linked to the learning
  outcome ids in `standards/`.
- **Industry certification tracking**.

AI tutoring, AI question generation and outcome-based analytics come right
after this core is complete and tested. The pilot uses one college as its first
organization, but nothing in the app is specific to manufacturing.

## Phones, tablets and the installable app (PWA)

The app is designed mobile first, so it works on phones, tablets and desktops,
and it will be installable as a Progressive Web App (an icon on the home screen
that opens full screen). Installing it does **not** mean it works offline.
Offline learning (for example, cached lessons or quiz answers saved without a
connection) is only available once it has been built and tested, and timed
exams will always need a connection. The install feature itself is planned and
not built yet.

## Project status

Phase 2 (platform foundation) is in progress; none of the pilot features above
are built yet. See [docs/progress.md](docs/progress.md) for what is done and what
is next, and [docs/architecture.md](docs/architecture.md) and
[docs/decisions/](docs/decisions/) for the approved plan, roadmap and pilot scope.

## Quick start

You need Node.js 22 or newer and Docker Desktop (for the PostgreSQL database).

```bash
docker compose up -d          # start the database
cp .env.example .env.local    # local settings
npm install
npm run db:deploy             # create the tables
npm run db:seed               # load made-up demo data
npm run dev                   # open http://localhost:3000
```

Full steps are in [docs/development.md](docs/development.md).

### All npm commands

These match the `scripts` in `package.json`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app for development at http://localhost:3000 |
| `npm run build` | Builds the production version |
| `npm run start` | Runs the production build (after `npm run build`) |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks TypeScript types |
| `npm run test` | Runs the unit tests once |
| `npm run test:watch` | Re-runs unit tests as you edit |
| `npm run test:e2e` | Browser and accessibility tests (run `npm run build` and, once, `npx playwright install chromium` first) |
| `npm run test:db` | Database tests, on the `lms_test` database |
| `npm run check` | Lint, type check and unit tests together |
| `npm run db:deploy` | Applies database migrations |
| `npm run db:migrate` | Creates a new migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Loads the made-up demo data (safe to run again) |
| `npm run db:studio` | Opens a browser view of the database tables |

## Built with

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL with Prisma, Zod, Vitest
and Playwright. Why each was chosen is recorded in [docs/decisions/](docs/decisions/).

## Repository map

| Folder | What is in it |
| --- | --- |
| `src/app/` | Pages and API routes |
| `src/core/` | Platform-wide code: database and settings (tenant context and permissions come next) |
| `src/modules/` | One folder per LMS feature area |
| `prisma/` | Database schema, migrations and demo data |
| `standards/` | Course standards and competencies (JSON), used as demo and import data |
| `tests/` | Browser (e2e) and database tests |
| `docs/` | Architecture, decisions, guides and progress |

## Contributing

Work in small pull requests, one topic each. Automated checks run on every pull
request and must pass before merging. AI assistants should read
[CLAUDE.md](CLAUDE.md) first.
