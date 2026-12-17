# Installation and development guide

How to run the LMS on your own computer and check that it works. (The full
Installation Guide grows with each build step; this covers step 1: sign-in and courses.)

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
npm run db:deploy                     # creates the tables
npm run db:seed                       # loads made-up demo organizations and users
```

`npm run db:seed` gives the demo accounts the password in `DEMO_PASSWORD`
(from `.env.local`), so you can try the app. Demo accounts:

| Email | Role |
| --- | --- |
| instructor@demo-college.example.edu | Instructor |
| admin@demo-college.example.edu | Admin (sees every course in the demo college) |
| student1@demo-college.example.edu | Student |

## Create your own account

```bash
npm run user:create -- --email you@college.edu --first Jane --last Doe --role instructor --organization "My College"
```

It asks for the password twice without showing it. `--organization` is needed
the first time only, to name your college. `--role` can be `instructor`,
`student` or `admin`. Running it again for the same email sets a new password.

Without Docker, install PostgreSQL 16, create two databases (`lms_dev` and
`lms_test`), and put their addresses in `.env.local` as shown in `.env.example`.

| Command | What it does |
| --- | --- |
| `npm run db:deploy` | Applies any new migrations to your database |
| `npm run db:migrate` | For developers: after editing `prisma/schema.prisma`, creates a new migration |
| `npm run db:seed` | Loads the demo data (safe to run again) |
| `npm run db:studio` | Opens a browser view of the database tables |
| `npm run user:create` | Creates a person who can sign in, or resets their password |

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
| `npm run test:e2e` | Browser tests on a phone and a desktop screen, including WCAG 2.2 AA accessibility scans, against the production build (run `npm run build` first; they sign in with the demo accounts, so run `npm run db:seed` first) |
| `npm run test:db` | Database tests (tables, rules, cross-organization protection) against the `_test` database; needs PostgreSQL running |

`npm run check` runs lint, type check and unit tests together.

## Where things live

```
prisma/         database schema, migrations and demo seed data
src/app/        pages and API routes (Next.js App Router)
src/app/api/v1/ REST API for mobile apps and integrations
src/core/       platform-wide code: database, settings, sign-in (src/core/auth)
src/modules/    one folder per LMS module (courses, content, files)
uploads/        uploaded course files (not committed; see below)
src/components/ shared screen pieces (menu, buttons, form fields)
scripts/        command-line tools such as user:create
src/lib/        small shared helpers
tests/e2e/      Playwright browser tests
docs/           architecture, decisions, guides
```

## Settings and secrets

Copy `.env.example` to `.env.local`. `.env.local` is never committed. The
passwords in `.env.example` are for a database on your own computer only.

## Uploaded files

Files that instructors upload are saved on the server's own disk, in the
folder named by `UPLOAD_DIR` in `.env.local` (default `./uploads` inside the
repository folder, which git ignores). Nothing is sent to any outside service.

- `MAX_UPLOAD_MB` sets the largest file allowed (default 1024 MB = 1 GB).
- Only these kinds of files are accepted: PDF, Word, PowerPoint, Excel, CSV,
  text, pictures (PNG, JPG, GIF, WebP), video (MP4, WebM, MOV) and audio
  (MP3, WAV, M4A).
- Files open only for people signed in who teach the course (students get
  access to published lessons in build step 3).
- **Back up the uploads folder together with the database.** A database backup
  alone does not contain the files.
