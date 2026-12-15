# Learning Management System

A multi-organization learning management system (LMS) for four kinds of
learning: higher education, technical education, corporate training and
workforce development. Each organization (a college, a company, a training
center) gets its own private space, branding, courses and users, all in one app.

The first release focuses on **technical education**: courses and lessons,
quizzes with instant feedback, competencies imported from course standards,
hands-on skills checklists, and progress tracking. It works on phones, tablets
and desktops, and can be installed as an app (PWA) so learners can study
anytime. Advanced Manufacturing courses are included as demo content only.

## Project status

Phase 2 (platform foundation) is in progress. See
[docs/progress.md](docs/progress.md) for what is done and what is next, and
[docs/architecture.md](docs/architecture.md) for the full approved plan and roadmap.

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

Full steps, including how to run the tests, are in
[docs/development.md](docs/development.md).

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
