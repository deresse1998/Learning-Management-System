# 0007. Next.js app at the repository root

Status: Accepted 2026-12-13 (Phase 2 step 1)

## Context

`docs/architecture.md` sketched the app under `apps/web/`, which suits a
"monorepo" holding several apps. Today there is one app, and monorepo tooling
adds setup steps the owner would have to learn.

## Decision

The Next.js app lives at the repository root (`package.json`, `src/`).
Modules go in `src/modules/<name>/`, platform code in `src/core/`. The
Streamlit tutor prototype, once merged, moves to `legacy/tutor/` (ADR 0005)
and keeps its own Python files, so the two do not collide.

## Consequences

- Simpler commands: `npm run dev` from the repository folder.
- If native mobile apps or separate services are added later, the app can move
  into `apps/web/` in one pull request; a new ADR will record that.
