# Course standards

One JSON file per course, named by course code without spaces (for example `IDSY1120.json`).
The AI tutor loads every `standards/*.json` file, and the LMS will import them into its
competency tables.

## Rules (approved by the instructor, 2026-12-13)

1. **Source attribution.** Every official outcome comes from a file whose `source` names the
   authority, publisher, catalog year, URL and retrieval date, and any editorial changes.
2. **Provisional label.** Courses whose outcomes are not the official ones have
   `"status": "provisional"` and `"official": false`, and their `note` says so.
3. **No misrepresentation.** Provisional outcomes must never be shown or described as officially
   approved course standards. Any screen, report or tutor answer that shows them must show the
   provisional label.
4. **Permanent ids.** An outcome id (for example `IDSY1120-06.2`) is never renumbered, reused or
   deleted. When official wording replaces provisional wording for the same outcome, keep the id.
   New outcomes get new ids. Every id ever issued is listed in `outcome-ids.tsv` (append only).
5. **Version history.** Every change bumps the file's `version` and `last_updated` and gets an
   entry in `CHANGELOG.md` naming the source of the change and who approved it.
6. **Correct ids in the tutor.** The tutor must tag every generated question and every evaluation
   of student work with the course code and outcome id it was generated for.

Approved standards are not changed without a documented source and a changelog entry.
`src/modules/competencies/standards.test.ts` checks rules 1, 2, 4 and 5 in CI.

## Format

```json
{
  "state": "GA",
  "system": "TCSG",
  "course": {"code": "IDSY 1120", "title": "Basic Industrial PLCs", "credits": 4,
             "prerequisites": "...", "description": "..."},
  "status": "official",
  "official": true,
  "version": "1.1.0",
  "last_updated": "2026-12-13",
  "source": {"authority": "...", "published_by": "...", "catalog_year": "2024-2025",
             "url": "https://...", "retrieved": "2026-12-13", "editorial_changes": "..."},
  "note": "...",
  "competencies": [
    {"id": "IDSY1120-01", "title": "Industrial Safety",
     "outcomes": [{"id": "IDSY1120-01.1", "text": "Mount a lock-out tag for use with a padlock."}]}
  ]
}
```

Required by the tutor's loader: `course.code`, `course.title`, `competencies[].id/title`,
`outcomes[].id/text`. The governance fields above are required by the CI check.
Outcomes may also carry an optional `level` with the syllabus's Bloom level
(for example `"level": "Cognitive Application"`).

## Status of each course

**official**, from Georgia Piedmont Technical College syllabi supplied by the instructor:
IDSY 1101, 1105, 1130; MCTX 2250; ECET 2111 (from the ECET 2110 syllabus).

**official**, from TCSG state standard syllabi published by Athens Technical College:
IDSY 1110, 1120, 1190, 1210, 1220, 1230; IDFC 1011, 1012; ELTR 1020;
ELCR 1005, 1030, 1040, 1060; AIRC 1005.

**provisional** (competency areas from the official course description; outcomes are placeholders):
AUMF 1110, 1150; IDFC 1013; ECET 1111, 1111L, 2111L.

## Replacing provisional outcomes with official ones

1. Match each official outcome to an existing provisional outcome with the same meaning and keep
   its id; give genuinely new outcomes new ids and add them to `outcome-ids.tsv`.
2. Provisional outcomes with no official match are retired: remove them from the course file,
   keep their ids in `outcome-ids.tsv`, and list them as retired in `CHANGELOG.md`.
3. Set `status` to `official`, `official` to `true`, fill in `source`, bump `version`
   and `last_updated`, and add a changelog entry.
