# 0001. One Next.js + PostgreSQL modular monolith

Status: Accepted 2026-12-13 (approved by the owner)

## Context

The master spec asks for a commercial, multi-tenant LMS with web, PWA and later
native apps, built by a small team. It names a stack and says not to use
microservices unless a documented need justifies them.

## Decision

- One Next.js application (React, TypeScript, Tailwind CSS, shadcn/ui) holds the
  pages, the REST API (`/api/v1`) and the business logic.
- Inside it, each LMS module lives in its own folder (`src/modules/<name>/`)
  and other modules call it only through its service functions.
- PostgreSQL with Prisma ORM; Zod validates every input; Auth.js handles login.
- Beside it: S3-compatible file storage, Redis + BullMQ for background jobs, an
  email service, and an AI provider adapter so the AI vendor can be swapped.
- Tests: Vitest and Playwright.

## Consequences

- One program to run, deploy and back up, which suits a small team.
- Module boundaries keep the code organized and let a module move out later if
  a real scaling need is documented (approved requirement 4).
- Native iOS and Android apps can be added later on the same REST API.
- The Streamlit tutor is not the LMS platform (see ADR 0005).
