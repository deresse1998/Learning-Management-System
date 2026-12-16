# Course standards changelog

Every change to a file in `standards/` gets an entry here, newest first, and bumps that
file's `version` and `last_updated`. Each entry names the courses, what changed, the source
of the new content, and who approved it.

Each release has a number, and a file's `version` is the release in which it last changed.
Releases: MAJOR when an outcome is retired, MINOR when outcomes are added or reworded or a
course changes status, PATCH for typo fixes and metadata only.

## 3.0.0 (2026-12-16)

Source: Georgia Piedmont Technical College syllabi for ECET 2110 Digital Systems II and
IDSY 1130 Industrial Wiring (v2), provided by the instructor on 2026-12-15. Approved by:
Deresse T. Dube (instructor), 2026-12-16: "Go ahead finish the syllabi i gave you".

- ECET 2111 (1.1.0 to 3.0.0): status `provisional` to `official`, from the ECET 2110 syllabus,
  whose course description is identical to ECET 2111's. Open question for the instructor:
  confirm ECET 2110 applies to ECET 2111, and whether it also applies to ECET 2111L
  (ECET 2111L stays provisional for now).
  - Kept ids with new official wording: ECET2111-01.1, 03.1, 03.2, 04.1, 06.1, 07.1, 07.2, 08.1.
  - New: competency ECET2111-09 Sequential Logic Circuits (09.1, 09.2), and 01.3, 03.3, 03.4,
    03.5, 04.2, 04.3, 04.4, 04.5, 06.2, 07.3, 07.4, 07.5, 08.3, 08.4, 08.5.
  - Retired (provisional, never official): ECET2111-01.2, ECET2111-02.1, ECET2111-05.1, ECET2111-05.2, ECET2111-08.2.
  - Competencies ECET2111-02 (the syllabus area has no outcomes) and ECET2111-05 (merged into
    04 in the syllabus) are no longer listed.
- IDSY 1130 (1.1.0 to 3.0.0): GPTC v2 syllabus applied to Industrial Safety, Grounding,
  Switches/Receptacles/Cord Connectors, Wire Sizing and Overcurrent Protection: Bloom levels
  added, IDSY1130-01.2 now "hand and power tools", description and prerequisites (None) from
  the syllabus. Open question for the instructor: the syllabus's Raceway Installation section
  lists three-phase, branch/feeder and transformer items and drops Branch and Feeder Circuits;
  IDSY1130-03 and IDSY1130-04 keep the state standard outcomes until confirmed. No ids changed.

## 2.0.0 (2026-12-15)

Source: Georgia Piedmont Technical College course syllabus for MCTX 2250 Mechatronics Capstone,
provided by the instructor on 2026-12-15. Approved by: Deresse T. Dube (instructor), standing
instruction of 2026-12-13 to apply official syllabus wording when supplied.

- MCTX 2250 (1.1.0 to 2.0.0): status `provisional` to `official`. The official syllabus has 14
  competency areas and 57 outcomes that do not correspond to the 7 provisional areas, so no
  provisional outcome had a match to keep its id.
  - New competencies MCTX2250-08 to MCTX2250-21 with outcomes MCTX2250-08.1 to MCTX2250-21.2,
    added to `outcome-ids.tsv`.
  - Retired (provisional, never official): MCTX2250-01.1, MCTX2250-01.2, MCTX2250-01.3, MCTX2250-02.1, MCTX2250-02.2, MCTX2250-02.3, MCTX2250-03.1, MCTX2250-03.2, MCTX2250-03.3, MCTX2250-04.1, MCTX2250-04.2, MCTX2250-04.3, MCTX2250-05.1, MCTX2250-05.2, MCTX2250-05.3, MCTX2250-06.1, MCTX2250-06.2, MCTX2250-06.3, MCTX2250-07.1, MCTX2250-07.2, MCTX2250-07.3, MCTX2250-07.4.
  - Added an optional `level` field on outcomes with the syllabus's Bloom level
    (for example "Cognitive Knowledge").
  - Prerequisites set to "None" per the syllabus. Description and credits (3) kept from the
    GPTC catalog: the syllabus description is cut off and it lists 4 credits.
  - Editorial changes are listed in the file's `source.editorial_changes`.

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
