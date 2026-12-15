# Universal LMS architecture and phased roadmap

Status: **Approved by the owner on 2026-12-13.** Phase 1 (architecture and planning) deliverable. Live working copy: [Claude Doc](https://claude.ai/artifact/V2UERbtzoNhAAnUjWktGy2); this file is the versioned record.

## Summary and decisions

Build one Next.js + PostgreSQL web app (a "modular monolith") where every record belongs to an organization, and ship it in phases. The first release (MVP) targets one market well, technical education, because that is the market you know and can test with real classes. Corporate, workforce and advanced features are switched on per organization in later phases, on the same code.

An honest scale check: the full specification is a commercial product that vendors build with large teams over several years. Working in small, tested pull requests, a realistic first release is the MVP below, with each later phase adding one area at a time. Nothing in this plan is built yet; this document is Phase 1 (architecture and planning) only.

**Decisions (all approved 2026-12-13, see `docs/decisions/`)**

1. **Stack: the one in the owner's spec** (Next.js, TypeScript, PostgreSQL, Prisma, Auth.js, Tailwind, shadcn/ui). It replaces Streamlit for the LMS. The Streamlit tutor stays as a working prototype and becomes the AI Learning Assistant module later.
2. **MVP scope** in the table below (technical-education first, multi-tenant from day one).
3. **Tenant isolation by shared database + organization id + PostgreSQL Row-Level Security** (section 4), with dedicated databases possible later for enterprise customers.
4. **Planning docs live in the repo** under `docs/` (one pull request, no code), so they stay versioned with the app.

Still open (decided in later phases): hosting provider and budget (Phase 9), the AI provider (Phase 6), email service (Phase 6).

**What ships first and what waits**

> **Updated 2026-12-14 ([ADR 0009](decisions/0009-pilot-scope-and-ai-sequence.md)):** the pilot now also includes attendance, assignments and submissions, examinations, instructor grading, laboratory sign-offs and certification tracking. AI tutoring, question generation and outcome analytics follow straight after the pilot core. See the revised plan in [progress.md](progress.md).

| Release | What it includes | Markets served |
| --- | --- | --- |
| MVP (Phases 2 to 4a) | Organizations, departments, users, invitations, login, roles and permissions, branding (logo, colors); courses, modules, lessons (text, video, PDF, images, links), draft/publish; enrollment; learner dashboard and progress; quizzes (multiple choice, multi-select, true/false, short answer) with auto-grading; competencies imported from your standards files; practical skills checklists with rubrics; basic gradebook; CSV user import; audit log; PWA install | Technical education, small colleges |
| Release 2 (Phase 4b) | Academic years and terms, programs, sections and CRNs, rosters, attendance, assignments with file upload and rubrics, full question bank, timed and randomized exams, final grades | Higher education |
| Release 3 (Phase 5) | Compliance requirements, expiration and renewal, manager approvals, overdue reports, learning paths, certificates with verification page, apprenticeship tracking, skills matrix | Corporate, workforce |
| Release 4 (Phase 6) | AI assistant (instructor, learner, admin) with instructor approval, analytics dashboards and exports, messaging, discussions, email notifications, SCORM 1.2/2004, xAPI, LTI 1.3, SSO (SAML/OIDC), webhooks | All |
| Later | Microsoft 365 and Google Workspace, video conferencing, external content libraries, e-commerce, subscriptions and billing, native mobile apps, dedicated deployments | Enterprise |

## Approved requirements

The owner approved this plan on 2026-12-13 with these binding requirements:

1. Support all four markets: higher education, technical education, corporate training, workforce development.
2. Multi-tenant architecture with strict organization-level data isolation.
3. Desktop web and mobile-friendly PWA experiences.
4. Modular architecture, so features are added without rebuilding the system.
5. The classroom AI tutor must not replace or limit the broader LMS architecture.
6. Manufacturing examples are demonstration content only.
7. Every architectural decision is documented in the repository (`docs/decisions/`).
8. Small, independently reviewable pull requests.
9. Automated tests run before merging each phase.
10. Existing functionality is never removed or broken.

## 1. Competitive feature analysis

Absorb is strongest in corporate training (automation, compliance, e-commerce, HR integrations); our edge is native academic and hands-on technical training, which Absorb treats as add-ons. Source: Absorb's public [LMS product page](https://www.absorbai.com/products/learning-management-system), read 2026-12-13. Used as a feature reference only; no branding, wording or code is copied.

| Area | Absorb (public page) | Our plan | Phase |
| --- | --- | --- | --- |
| Administration | Rule-based automation, user management, multi-portal environments | Organizations, departments, campuses, rule-based enrollment, per-org branding | MVP, rules in 5 |
| Content and authoring | Built-in course authoring, content libraries, SCORM, xAPI, HTML5 | Lesson editor, file and video lessons, versions; SCORM/xAPI player | MVP, 6 |
| AI | AI agents, AI course generation, learner nudges, AI search, predictive analytics | AI assistant for instructors, learners, admins; instructor approval before publishing | 6 |
| Skills | Skills-gap detection, personalized upskilling, mentoring | Competencies from state standards, skills matrix, practical checklists, apprenticeship tracking | MVP, 5 |
| Learner experience | Branded, accessible interface, gamification, multi-language, mobile app | Branded PWA, WCAG 2.2 AA, light/dark themes; gamification and translations later | MVP, later |
| Compliance | Compliance tracking, certifications, reminders, audit readiness | Training requirements, expiry, renewals, overdue reports, audit log | 5 |
| Reporting | Dashboards, KPI links, ROI calculator | Role dashboards, exports to CSV, Excel, PDF | MVP basic, 6 |
| Integrations | HCM and CRM connectors, API, webhooks, headless | REST API, webhooks, SSO, LTI 1.3; HR connectors later | 6, later |
| E-commerce | Course sales, many payment gateways | Not planned until after Release 4 | Later |
| Academic tools | Not featured on the page | Terms, sections, CRNs, rosters, attendance, gradebook | 4 |

## 2. Product requirements

The platform has 17 modules from your spec; each is a folder of code with its own data tables, services and screens, switched on per organization. A requirement counts as done only when it meets your Definition of Done (section 14 of the spec).

| # | Module | MVP requirements (must) | Later requirements |
| --- | --- | --- | --- |
| 1 | Organization management | Create organization, profile, logo and colors, departments, campuses, invite users, org admins, settings, feature switches per market | Subscriptions, licenses, billing |
| 2 | User management | Email/password login, password reset, profiles, CSV import, groups, department and role assignment, activate/deactivate, activity history | Excel import, SSO |
| 3 | Course management | Create, edit, publish, categories, catalog, enrollment, instructor assignment, availability dates, completion rules | Prerequisites, schedules, expiration, reviews |
| 4 | Course authoring | Rich text, video, audio, PDF, images, embeds, links, drag-and-drop ordering, preview, draft and published versions, duplicate course | PowerPoint conversion, SCORM, xAPI, interactive lessons |
| 5 | Learner portal | Dashboard, catalog, self-enroll, assigned training, lessons, downloads, quizzes, grades, progress, feedback, learning history | Certificates (Release 3) |
| 6 | Academic management | (none in MVP) | Years, terms, programs, codes, sections, CRNs, rosters, registration, attendance, gradebook, final grades |
| 7 | Technical and practical training | Competency checklists, configurable rubrics, practical and demonstration assessments, instructor sign-off, safety training records | Skills matrices, equipment records, certification tracking, apprenticeship progress |
| 8 | Corporate and compliance | (none in MVP) | Onboarding, mandatory and refresher training, expiration, department requirements, manager approvals, overdue reports |
| 9 | Workforce development | (none in MVP) | Career pathways, apprenticeships, development plans, job-readiness, credentials |
| 10 | Assessment engine | Multiple choice, multi-select, true/false, short answer, passing score, auto-grading, retakes, attempt history | Matching, fill-in-blank, essay, image questions, banks, randomizing, time limits, exam security |
| 11 | Assignments | (none in MVP) | Instructions, files, deadlines, submissions, rubric grading, feedback, resubmission, late policies |
| 12 | Learning paths | (none in MVP) | Sequences, required/optional courses, milestones, program completion, individual plans |
| 13 | AI assistant | (none in MVP; Streamlit tutor stays a prototype) | Instructor content generation with approval, learner tutor limited to authorized materials, admin insights |
| 14 | Reporting | Enrollment, completion and quiz results per course, CSV export | Full dashboards, PDF and Excel export, compliance and engagement reports |
| 15 | Communication | Course announcements, in-app notifications | Messaging, discussions, email, reminders |
| 16 | Certificates | (none in MVP) | Templates, PDF generation, verification ids, expiry, renewal, public verification page |
| 17 | Integrations | (none in MVP) | SCORM 1.2/2004, xAPI, LTI 1.3, REST API, webhooks, SSO, Microsoft 365, Google Workspace, video conferencing |

## 3. System architecture

One Next.js application holds the web screens, the API and the business logic; PostgreSQL stores every record; background jobs and files live beside it. This is a "modular monolith": one program to run and deploy, but split inside into module folders that talk only through each other's service functions, so a module could move out later if a real scaling need appears.

```mermaid
flowchart TB
  C["Browser or installed PWA<br/>(native apps later)"] --> APP
  subgraph APP["Next.js app (one deployable program)"]
    P["Web pages<br/>React, Tailwind, shadcn/ui"] --> G
    A["REST API /api/v1<br/>mobile apps, integrations"] --> G
    G["Request guard<br/>session, organization, permission, Zod, rate limit"] --> S
    S["Module services<br/>(one folder per module)"]
  end
  S --> DB[("PostgreSQL via Prisma<br/>Row-Level Security by organization")]
  S --> F["S3-compatible storage"]
  S --> J["Redis + BullMQ jobs"]
  S --> E["Email service"]
  S --> AI["AI provider adapter"]
```

Every request, from a page or the API, passes the same guard before any module service runs, and the database itself refuses rows from other organizations.

**Layers, in the order a request passes through them**

1. **Browser or installed PWA** (phone, tablet, desktop). Native iOS/Android apps later call the same API.
2. **Next.js app**: pages built with React, Tailwind and shadcn/ui; REST endpoints under `/api/v1/...` for mobile apps and integrations.
3. **Request guard**: checks the login session (Auth.js), finds the user's organization, checks the permission needed, validates input with Zod, applies rate limits.
4. **Module services**: plain TypeScript functions per module (courses, assessments, compliance...). All database access goes through them, never straight from a page.
5. **Data layer**: Prisma talks to PostgreSQL. Every query runs inside a transaction that sets the current organization, and PostgreSQL Row-Level Security refuses rows from any other organization.
6. **Supporting services**: S3-compatible file storage (videos, PDFs, submissions) with private links that expire; Redis + BullMQ for background jobs (emails, reminders, imports, certificate PDFs, AI calls); an email service; an AI provider adapter so the AI vendor can be swapped.

**Code layout (planned)**

```
package.json, src/   Next.js app at the repository root (ADR 0007)
src/app/             pages, layouts and API routes (/api/v1/...)
src/modules/<name>/  one folder per module: service.ts, schema.ts (Zod), ui/, tests
src/core/            tenant context, permissions, audit log, files, jobs, AI adapter
prisma/              schema.prisma, migrations/, seed (made-up sample data only)
docs/                architecture, ERD, permission matrix, guides, decisions (ADRs)
tests/e2e/           Playwright browser tests
legacy/tutor/        current Streamlit tutor prototype, until ported
```

## 4. Multi-tenant database design (ERD)

Every business table carries `organization_id`, and that column is part of its indexes and foreign keys, so a course in one organization can never point at a user in another. The only tables without it are platform-level ones (platform admins, plans, the global permission list).

```mermaid
flowchart TB
  O["Organization (tenant)"] --> D["Department, Campus"]
  O --> U["User (membership)"]
  O --> CO["Course, Section"]
  O --> CP["Competency"]
  D --> UR["UserRole (scoped)"]
  U --> UR
  UR --> R["Role, Permission"]
  U --> EN["Enrollment"]
  CO --> EN
  EN --> PG["Progress, Grade"]
  CO --> M["Module"]
  M --> L["Lesson, Assessment"]
  CP --> OC["Outcome (standard)"]
  OC --> SE["SkillEvaluation"]
  OC -. tagged .-> L
```
Arrow = one to many. Dashed = lessons and questions tagged with standards. Every table carries `organization_id`.

**How tenant isolation is enforced, in three layers**

1. **App layer**: the request guard puts the user's organization in a tenant context; services refuse to run without it.
2. **Database layer**: Row-Level Security policies on every tenant table allow only rows where `organization_id` equals the current session's organization. A bug in app code still cannot read another organization's data.
3. **Constraint layer**: composite foreign keys such as `(organization_id, course_id)` make cross-organization links impossible to store.

Automated tests try to read and write across organizations for every module and must fail (section 14).

**Table groups** (your 36 required tables, plus a few joins they need)

| Group | Tables |
| --- | --- |
| Tenancy | Organizations, OrganizationSettings, Departments, Campuses, Subscriptions, FeatureFlags |
| Identity and access | Users, UserProfiles, Memberships (user in an org), Roles, Permissions, RolePermissions, UserRoles (with scope: org, department, course or section), Groups, Invitations, Sessions |
| Academic | AcademicYears, AcademicTerms, Programs, Courses, CourseSections, Instructors (section staff), Enrollments, Attendance |
| Content | Modules, Lessons, LearningMaterials, ContentVersions, Files |
| Assessment | Assessments, Questions, Answers (choices), Attempts, Responses, Assignments, Submissions, Rubrics, RubricCriteria, Grades |
| Skills and compliance | Competencies, CompetencyOutcomes, ItemCompetencies (tags), SkillEvaluations, TrainingRequirements, LearningPaths, LearningPathItems, Certifications, CertificateTemplates |
| Progress | CourseProgress, LessonProgress |
| Communication | Announcements, Messages, Notifications |
| Oversight | AuditLogs, AIInteractions |

A full Database Dictionary (every column, type and rule) will be written in `docs/` and kept in step with `prisma/schema.prisma` from Phase 2 on.

## 5. User role and permission matrix

Permissions are the building blocks ("course.edit", "grade.view.any"); roles are named bundles of permissions; a user gets a role **at a scope** (whole organization, one department, one course or one section). The app checks "does this user hold permission X at a scope that covers this record?" A user can hold several roles, for example Instructor in one department and Learner in another.

- **Built-in roles** below ship with every organization and cannot be deleted.
- **Custom roles**: org admins copy a built-in role or start blank, then tick permissions. They can only grant permissions they hold themselves.
- **Platform roles** live outside any organization and can enter one only through a logged "support access" session the organization can see in its audit log.

Key: **F** full, **S** own scope only (their department, course or section), **O** own records only, **R** read only, blank = none.

| Role | Org settings and branding | Users and roles | Courses and content | Enroll learners | Grade and evaluate | View grades and records | Reports | Compliance and certificates | AI content tools | Audit log |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Platform Super Admin | F (support access) | F (support access) |  |  |  |  | Platform |  |  | F |
| Platform Support Admin | R (support access) | R (support access) | R (support access) |  |  |  | Platform |  |  | R |
| Platform Billing Admin | Billing only |  |  |  |  |  | Billing |  |  |  |
| Organization Admin | F | F | F | F |  | F | F | F | F | F |
| Department Admin | S | S | S | S |  | S | S | S | S | S |
| Academic Admin | Academic setup | R | S | S |  | S | S |  |  | R |
| Training Manager |  | R | S | S |  | S | S | F | S |  |
| Instructor |  |  | S (own courses) | S | S | S | S | Issue in own courses | S (needs approval) |  |
| Teaching Assistant |  |  | R |  | S (if allowed) | S |  |  |  |  |
| Reviewer |  |  | R |  | S (assigned items) | S |  |  |  |  |
| Manager |  |  | R | Assign to own team | Approve requests | Own team | Own team | Own team |  |  |
| Student / Learner |  |  | Enrolled only | Self-enroll |  | O |  | Own certificates | Tutor only |  |
| Employee / Learner |  |  | Enrolled only | Self-enroll |  | O |  | Own certificates | Tutor only |  |

The full matrix (about 80 permissions, one row each) will live in `docs/permissions.md` and in a seed file the code reads, so the document and the app can never disagree.

## 6. Application navigation structure

Everyone sees the same frame: a top bar (org logo, search, notifications, theme toggle, profile and role switcher), a collapsible left menu built from the user's permissions, and breadcrumbs. Menu items a user lacks permission for are not shown, and their pages refuse access anyway. On phones the left menu becomes a bottom bar with up to five items plus "More".

| Experience | Menu items |
| --- | --- |
| Platform admin (`/platform`) | Organizations, Plans and billing, Support access, System health, Audit log |
| Organization admin (`/admin`) | Dashboard, People (users, groups, invitations, import), Structure (departments, campuses), Roles and permissions, Courses and catalog, Academic setup, Compliance, Certificates, Reports, Branding and settings, Integrations, Audit log |
| Instructor (`/teach`) | Dashboard, My courses (content, roster, gradebook, skills sign-off), Question bank, Grading queue, Announcements, Reports, AI assistant |
| Learner (`/learn`) | Home, My courses, Catalog, Assigned training, Grades, Skills, Certificates, History, AI tutor |
| Manager or reviewer (`/team`) | Team dashboard, Approvals, Team compliance, Evaluations to review, Reports |

## 7. Administrator dashboard design

The organization admin lands on "what needs attention today", then trends. Top row: four number tiles (active learners, active courses, completions this month, overdue training), each linking to its filtered report. Below: an "Action needed" list (pending invitations, courses awaiting publish approval, AI drafts awaiting review, failed imports), an enrollment and completion trend chart for the last 12 weeks, and a department table (learners, completion rate, overdue count) with filters for department, campus and date range. Every tile and chart opens a report that exports to CSV.

## 8. Instructor dashboard design

The instructor lands on their teaching to-do list. Top: "Today" cards per course section (next session, items to grade, learners at risk). Middle: a grading queue (quiz short answers, practical skills awaiting sign-off) sorted by oldest first. Right or below on mobile: course progress bars per course, and a competency heat map per section showing which standards the class has mastered. Quick actions: new lesson, new quiz, post announcement, record a skills evaluation on a tablet in the lab.

## 9. Student dashboard design

The learner lands on "continue where you left off": one large card for the last lesson opened, then due-soon items (quizzes, assignments, expiring training) with dates, then course cards with progress rings. A skills panel shows standards mastered versus remaining; certificates and recent grades sit lower. Everything is one column on a phone and two on a desktop.

## 10. Mobile application design

The mobile experience is the same web app installed as a Progressive Web App (PWA): it gets a home-screen icon, opens full-screen, and receives push notifications on Android and on iOS 16.4 or later. Designs start at a 360 px wide phone, then widen.

- Touch targets at least 44 by 44 px; bottom navigation for learners; sticky "Next lesson" button.
- Videos stream at adjustable quality; PDFs open in the built-in viewer with a download option.
- Assignment upload from camera or files; quizzes one question per screen with large answer buttons.
- Offline (where sensible): recently opened lessons and PDFs are cached; quiz answers and skills sign-offs made offline are queued and sent when back online. Timed exams require a connection.
- Native iOS and Android apps later reuse the same `/api/v1` REST endpoints and login tokens, so the backend does not change.

## 11. Security architecture

Security is built into Phase 2, not added at the end. Each control below has an owner module and a test.

| Area | Control |
| --- | --- |
| Login | Auth.js sessions in secure, HTTP-only cookies; passwords hashed with Argon2id; lockout and rate limits on login and reset; optional two-factor (TOTP) for admins; SSO (SAML 2.0, OpenID Connect) in Phase 6 |
| Authorization | Every API route and server action declares the permission it needs; one shared guard checks it; deny by default |
| Tenant isolation | Tenant context + PostgreSQL Row-Level Security + composite foreign keys (section 4); cross-tenant tests in CI |
| Input | Zod validation on every input; Prisma parameterized queries (no SQL injection); React escaping plus a strict Content Security Policy (XSS); CSRF protection on forms |
| Files | Type and size checks, virus scan job, stored privately, served through short-lived signed links, never from the app's own folder |
| Secrets | Environment variables only, never in the repo or browser code; `.env.example` lists names without values |
| Data protection | HTTPS everywhere; database and storage encrypted at rest by the host; nightly backups kept 30 days with a tested restore |
| Audit | Append-only AuditLogs for logins, role changes, grade changes, exports, support access, AI approvals |
| Privacy | FERPA-aware defaults for colleges (no public directory info); data retention settings per organization; export and delete of a user's data on request; sample data only in the repo |
| AI | Only the minimum course content is sent to the AI provider, never other students' records; a provider with no training on our data; every AI call logged in AIInteractions; AI drafts unpublished until an instructor approves |
| Exams | Attempt logging, time limits enforced on the server, randomized order, answer keys never sent to the browser |

## 12. Integration strategy

Standards-based integrations come first, because one standard connects many products. Each integration sits behind an adapter in `src/core/integrations/`, and `docs/integrations.md` will list each as Planned, Partial or Complete, as your spec requires.

| Integration | Purpose | Approach | Phase |
| --- | --- | --- | --- |
| REST API (`/api/v1`) | Mobile apps, partners, scripts | Versioned JSON API with API keys per organization, documented with OpenAPI | 3 onward |
| Webhooks | Tell other systems about completions, enrollments | Signed HTTP posts, retries via BullMQ | 6 |
| SSO | Log in with the school or company account | SAML 2.0 and OpenID Connect per organization | 6 |
| SCORM 1.2 and 2004 | Play packaged courses from authoring tools | Upload zip, unpack to storage, JavaScript runtime records progress | 6 |
| xAPI | Record learning activity in a standard format | Built-in learning record store endpoint | 6 |
| LTI 1.3 | Launch external tools, or let other LMSs launch our content | LTI 1.3 Advantage (tool and platform) | 6 |
| Microsoft 365, Google Workspace | Login, calendar, files | OIDC login first; Drive and OneDrive file picking later | Later |
| Video conferencing | Live classes | Zoom and Teams meeting links on sessions | Later |
| External content libraries | Buy-in courses | Via SCORM, xAPI or LTI | Later |

## 13. Development roadmap

The phases follow your spec, with Phase 4 split so the MVP reaches real students sooner. Each phase ends at a gate: you try it with made-up sample data and approve before the next starts. Each bullet below is roughly one pull request you can review.

```mermaid
flowchart LR
  P1["1 Plan (done)"] --> P2["2 Foundation"] --> P3["3 Core learning"] --> P4a["4a MVP finish"] --> G{{"MVP gate: pilot with one class"}}
  G --> P4b["4b Academic"] --> P5["5 Corporate and workforce"] --> P6["6 AI, analytics, integrations"] --> LT["Later"]
```
Phases 7 to 9 (mobile polish, testing, production) run alongside every phase.

**Phase 2: Platform foundation** (first coding phase)

1. Project skeleton: Next.js, TypeScript, Tailwind, shadcn/ui, lint, Vitest, Playwright, GitHub Actions checks; Streamlit tutor moved to `legacy/tutor/`.
2. Database: PostgreSQL in Docker for local work, Prisma schema for tenancy and identity tables, first migration, sample seed.
3. Tenant context and Row-Level Security, with cross-tenant tests.
4. Login: Auth.js email and password, password reset, sessions.
5. Roles and permissions: tables, built-in roles, the permission guard, tests.
6. App shell: layouts, role-based menu, light and dark themes, accessibility checks.
7. Organization admin: organization profile, branding, departments, campuses, invitations, audit log view.

> The paragraph below is the original 2026-12-13 sequence. The current sequence is in [progress.md](progress.md) (ADR 0009).

**Phase 3: Core learning** (users, CSV import, courses, authoring, enrollment, learner portal, progress). **Phase 4a: MVP completion** (quizzes with auto-grading, competencies import from `standards/*.json`, practical skills checklists and rubrics, basic gradebook, PWA install). **MVP gate: pilot with one of your own classes.** Then Phase 4b (academic management), Phase 5 (corporate and workforce), Phase 6 (AI, analytics, communication, integrations), with Phase 7 (mobile polish), 8 (QA) and 9 (production) running alongside rather than only at the end.

**Main technical risks**

- Scope: the spec is very large; mitigation is the strict phase gates above.
- Tenant data leaks: mitigated by three layers of isolation and automated cross-tenant tests.
- SCORM and LTI are complex standards; we may use a well-maintained open-source library and will document any we add.
- AI cost, accuracy and privacy: instructor approval, limits per organization, logged calls.
- Hosting cost and upkeep for a non-developer owner: choose a managed host (section 15) and keep it to a few services.

## 14. Testing strategy

A feature is not done until its tests pass in GitHub Actions on every pull request.

| Layer | Tool | What it checks |
| --- | --- | --- |
| Unit | Vitest | Service rules: grading, completion, permission checks, date rules |
| Integration | Vitest + a real test PostgreSQL | Services with the database, migrations, Row-Level Security |
| Tenant isolation | Vitest | For every module: org A user tries to read and change org B data, must fail |
| Authorization | Vitest | Every route against every built-in role, generated from the permission matrix |
| End-to-end | Playwright | Main journeys on phone and desktop sizes: invite, log in, build course, enroll, take quiz, sign off skill |
| Accessibility | axe with Playwright | WCAG 2.2 AA checks on every page |
| Security | npm audit, dependency alerts, OWASP ZAP scan before release | Known vulnerabilities, common web attacks |
| Performance | k6 before release | Response times with realistic load |

## 15. Deployment strategy

The app is built as one Docker container configured only by environment variables, so it can run on any cloud. Three environments: local (your computer or GitHub Codespaces), staging (for you to test each phase), production.

- **Shared hosting (default)**: one app, one database, many organizations, isolated as in section 4.
- **Dedicated deployment (enterprise option)**: the same container and migrations pointed at a customer's own database and storage.
- **Recommended starting host**: a managed platform that runs containers and provides PostgreSQL, Redis and backups (options compared in Phase 9, with monthly costs, for your approval).
- Migrations run automatically on deploy; nightly backups with a monthly restore test; error tracking and uptime monitoring; HTTPS certificates managed by the host.

## How the current repo work fits

- **Streamlit tutor app**: stays as a working prototype now; in Phase 6 its question-generation logic is ported into the AI Learning Assistant module, then the Streamlit version retires.
- **Standards files** (`standards/*.json`, course, competencies, outcomes): become the import format for the Competencies and CompetencyOutcomes tables in Phase 4a. Outcome ids such as MCHT1011-01.1 tag lessons, questions and skills checklists.
- **README.md and CLAUDE.md**: updated in Phase 2 with the new stack and run steps.

## Glossary

| Term | Plain meaning |
| --- | --- |
| Multi-tenant | One app serves many organizations, each seeing only its own data |
| Tenant | One customer organization (a college, company or training center) |
| Modular monolith | One program to run, organized inside into separate modules |
| RBAC | Role-based access control: what you can do depends on your roles |
| Row-Level Security | A PostgreSQL feature that hides rows the current organization does not own |
| Migration | A versioned script that changes the database structure safely |
| PWA | A website that installs and behaves like a phone app |
| SCORM, xAPI, LTI | Industry standards for packaged courses, activity tracking and tool launching |
| MVP | Minimum viable product: the smallest release real users can benefit from |
