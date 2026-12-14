# Course standards changelog

Every change to a file in `standards/` gets an entry here, newest first, and bumps that
file's `version` and `last_updated`. Each entry names the courses, what changed, the source
of the new content, and who approved it.

Versions: MAJOR when an outcome is retired, MINOR when outcomes are added or reworded or a
course changes status, PATCH for typo fixes and metadata only.

## 1.2.0 (2026-12-14)

Source: Georgia Piedmont Technical College course syllabi provided by the instructor on
2026-12-14: IDSY 1101 DC Circuit Analysis (Summer 2025) and IDSY 1105 AC Circuit Analysis
(Spring 2027). Approved by: Deresse T. Dube (instructor), standing instruction of 2026-12-13
to apply official syllabus wording when supplied. All existing ids kept.

- IDSY 1101 (1.1.0 to 1.2.0): wording now follows the GPTC syllabus.
  - IDSY1101-01 title: "Introduction to OSHA Safety Regulations" to "Introduction to OSHA and Safety Regulations".
  - IDSY1101-01.5: "Demonstrate use of the lab emergency power disconnect" to "Discuss the purpose and use of the Lab Emergency Power Disconnect".
  - IDSY1101-04.1: adds "simple series/parallel combination".
  - IDSY1101-05.4: "a short" to "a short circuit".
  - IDSY1101-06.4, 06.5: "electrical/electronics" to "electrical/electronic".
  - Prerequisites "Program admission" to "None"; description updated to the GPTC wording.
- IDSY 1105 (1.1.0 to 1.2.0): wording now follows the GPTC syllabus.
  - Added IDSY1105-01.5 "Demonstrate use of the Lab Emergency Power Disconnect ("Kill Switch")." (new id).
  - IDSY1105-05.5: "voltage-turns ratios" to "voltage-turn ratios".
  - IDSY1105-07.4, 07.5: "electrical/electronics" to "electrical/electronic".
  - Prerequisites "IDSY 1101" to "Program admission"; description updated to the GPTC wording.
- Both files: `source` now names the GPTC syllabus as the primary document, with the Athens
  Technical College state syllabus kept as corroboration.
- No outcomes retired.

## 1.1.0 (2026-12-13)

Approved by: Deresse T. Dube (instructor), 2026-12-13, with the governance rules in README.md.

- All 25 courses: added `version`, `last_updated`, `official`, and a structured `source`
  (authority, publisher, catalog year, URL, retrieval date, editorial changes).
- MCTX 2250, AUMF 1110, AUMF 1150, IDFC 1013, ECET 1111, ECET 1111L, ECET 2111, ECET 2111L:
  status changed from `draft` to `provisional`, `official: false`, with a note that the
  outcomes are not officially approved course standards. No outcome text or ids changed.
- Added `outcome-ids.tsv`, the permanent outcome id register (727 ids).
- Added an automated check (`src/modules/competencies/standards.test.ts`) that runs in CI.

## 1.0.0 (2026-12-13, PR #6)

- Added 25 course files, 727 outcomes.
- 17 official: IDSY 1101, 1105, 1110, 1120, 1130, 1190, 1210, 1220, 1230; IDFC 1011, 1012;
  ELTR 1020; ELCR 1005, 1030, 1040, 1060; AIRC 1005. Source: TCSG state standard syllabi as
  published by Athens Technical College (2024-2025, or 2022-2023 for ELCR); minor typos corrected.
- 8 drafted: MCTX 2250; AUMF 1110, 1150; IDFC 1013; ECET 1111, 1111L, 2111, 2111L. Competency
  areas from the Georgia Piedmont Technical College catalog course descriptions; outcomes drafted.
