# 0009. Pilot scope: full instructor feature list, AI after the core

Status: Accepted 2026-12-14. Changes the release table and Phase 4 plan in
[architecture.md](../architecture.md); everything else there still stands.

## Context

The approved roadmap (2026-12-13) put attendance, assignments, exams and
certifications in later releases (4b and 5) and AI in Phase 6. On 2026-12-14
the owner restated what the first pilot with real Advanced Manufacturing and
Industrial Systems Technology classes at Georgia Piedmont Technical College
must do. A shop class cannot run without attendance, assignments, exams, lab
sign-offs and certification tracking, so those move earlier.

## Decision

The pilot release includes: student and instructor accounts; the four roles
(student, instructor, department administrator, LMS administrator) scoped by
organization, department and campus; courses with video and document lessons;
enrollment; assignments and submissions; quizzes and examinations; automatic
and instructor grading; gradebook; progress tracking; attendance; laboratory
(hands-on) assessments; competency tracking with instructor sign-offs; and
industry certification tracking.

Rules the owner set for this work:

1. Learning outcome ids from `standards/` are the backbone. Every lesson,
   question, assessment, submission and performance record can be linked to
   one or more outcome ids. Ids never change.
2. Official TCSG outcomes and provisional (instructor-drafted) outcomes stay
   separate in the data and are labelled differently on screen.
3. Isolation uses both PostgreSQL Row-Level Security and permission checks in
   the application (ADR 0002, ADR 0003).
4. AI tutoring, AI question generation and outcome-based analytics are built
   only after the core is complete and tested. The Streamlit prototype
   (`legacy/tutor/`, ADR 0005) is then ported into the app. AI-written
   questions carry an outcome id and need instructor approval.
5. The platform stays universal and multi-tenant. The pilot uses real
   Georgia Piedmont courses as its first tenant; that does not make the data
   model manufacturing-specific.
6. Approved requirement 6 in [architecture.md](../architecture.md)
   ("Manufacturing examples are demonstration content only") still stands
   with its original intent. Manufacturing content used in general
   demonstrations must remain demo content. The GPTC pilot is an explicitly
   authorized exception and may use actual GPTC course materials and approved
   course standards.

## Consequences

- The pilot is larger, so it arrives later than the original MVP. Phase gates
  and small pull requests (ADR 0006) stay in place.
- Pieces of Release 2 (terms, sections, rosters, full question bank) and of
  Release 3 (certificates) are built in a simple form first and extended later.
- AI and analytics move to the step right after the pilot core instead of the
  end of the roadmap.
