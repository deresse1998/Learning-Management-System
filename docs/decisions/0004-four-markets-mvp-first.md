# 0004. One platform for four markets, technical education MVP first

Status: Accepted 2026-12-13 (approved by the owner)

## Context

The platform must serve higher education, technical education, corporate
training and workforce development (approved requirement 1) without separate
applications. The full scope is far larger than a first release.

## Decision

- One codebase. Market-specific modules (academic management, compliance,
  workforce, and so on) are switched on per organization with feature flags in
  OrganizationSettings.
- The data model includes all four markets from the start (for example, terms
  and sections for colleges, training requirements and expiry for companies), so
  later phases add features without reworking the foundation.
- The first release (MVP, Phases 2, 3 and 4a) targets technical education,
  where the owner can pilot with real classes. Releases 2 to 4 add higher
  education, corporate and workforce, then AI, analytics and integrations.
- Every release works on desktop web and as a mobile PWA (approved
  requirement 3).

## Consequences

- Academic features must never be required for corporate organizations, and
  the reverse; feature flags and role menus hide what an organization does not
  use.
- The MVP gate is a pilot with one class using made-up or consented data.
