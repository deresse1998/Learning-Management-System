# Development progress report

Current plan, approved by the owner on 2026-12-14 ([ADR 0009](decisions/0009-pilot-scope-and-ai-sequence.md)).
Each step is split into small pull requests. A step starts only after the
owner has tested and approved the one before it.

| Step | What it covers | Status |
| --- | --- | --- |
| Planning | Architecture, roadmap, decision records ([architecture.md](architecture.md), [decisions/](decisions/)) | Done, approved 2026-12-13 |
| Course standards | 25 courses, permanent outcome ids, official vs provisional labels, change log ([standards/](../standards/)) | Done (PRs #6, #8) |
| 1. Repository cleanup | Merged standards governance (#8) and database (#5), closed old PRs (#1, #7), updated these docs | Done, awaiting owner review |
| 2. Foundation | Tenant context and PostgreSQL Row-Level Security, login (Auth.js), roles scoped by organization, department and campus, permission checks, audit log, app shell, PWA install | Not started |
| 3. Pilot core | Import standards into the database; courses, lessons (video, documents); enrollment; assignments and submissions; quizzes and exams; automatic and instructor grading; gradebook; progress; attendance; lab assessments and competency sign-offs; certification tracking. Everything linked to outcome ids | Not started |
| 4. AI and analytics | Port the tutor prototype (`legacy/tutor/`, PR #2); AI tutoring; AI question generation with outcome ids and instructor approval; outcome-based analytics. Then the pilot with a real class | Not started |
| Later | Wider higher-education, corporate and workforce features, integrations, production hosting ([architecture.md](architecture.md) section 13) | Not started |

## Done so far

| PR | What | Merged |
| --- | --- | --- |
| #3 | Architecture, roadmap, decision records | 2026-12-13 |
| #4 | Next.js project skeleton, tests and CI | 2026-12-13 |
| #6 | Course standards (25 courses, 727 outcomes) | 2026-12-13 |
| #5 | PostgreSQL, Prisma, organizations, departments, campuses, users | 2026-12-14 |
| #8 | Standards governance; GPTC wording for IDSY 1101 and 1105 | 2026-12-14 |
