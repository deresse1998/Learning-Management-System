# 0005. AI tutor stays a prototype; manufacturing content is demo only

Status: Accepted 2026-12-13 (approved by the owner)

## Context

A Streamlit classroom AI tutor and a standards file format were started before
the LMS architecture was approved. The owner requires that the tutor must not
replace or limit the broader LMS (approved requirement 5), and that the initial
manufacturing examples are demonstration content only (approved requirement 6).

## Decision

- The Streamlit tutor is a standalone prototype. It does not set the LMS stack,
  data model, login or hosting. In Phase 2 it moves to `legacy/tutor/` so it
  keeps working (approved requirement 10).
- In Phase 6 its useful logic (question generation from standards) is ported
  into the LMS AI Learning Assistant module, which adds tenant isolation,
  course permissions and instructor approval. The Streamlit version then
  retires.
- The `standards/*.json` format (course, competencies, outcomes) becomes an
  import format for the Competencies tables in Phase 4a.
- Advanced Manufacturing courses, standards and lessons are seeded only as
  clearly labeled demonstration data. Nothing in the code assumes manufacturing;
  every organization brings its own courses and standards.

## Consequences

- No LMS feature may depend on Streamlit.
- Demo seed data is made up and marked as demo, and never includes real
  student information.
