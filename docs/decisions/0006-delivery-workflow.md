# 0006. Small pull requests, tests before merge, nothing broken

Status: Accepted 2026-12-13 (approved by the owner)

## Context

The owner reviews every change and is not a full-time developer. The spec's
Definition of Done requires working UI, backend, database, authorization,
validation, error handling, tests, mobile and desktop layouts, and updated docs.

## Decision

- Work in small, independently reviewable pull requests, one topic each
  (approved requirement 8). The roadmap in `docs/architecture.md` lists them.
- Automated tests run in GitHub Actions on every pull request from Phase 2
  step 1 onward; a phase is merged only when they pass (approved requirement 9).
- No change removes or breaks existing functionality; when something must move,
  it keeps working in its new place (approved requirement 10).
- Every architectural decision gets an ADR in this folder (approved
  requirement 7). `docs/progress.md` and `docs/bugs.md` are kept current.

## Consequences

- More pull requests, each easier to review.
- A feature is reported as complete only after it meets the Definition of Done.
