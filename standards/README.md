# Course standards

One JSON file per course, named by course code without spaces (for example `IDSY1120.json`).
The tutor app loads every `standards/*.json` file, and the LMS will import them into its
competency tables. Outcome ids (for example `IDSY1120-06.2`) are permanent: lessons, questions
and skill checklists are tagged with them, so never renumber or reuse an id.

```json
{
  "state": "GA",
  "system": "TCSG",
  "course": {"code": "IDSY 1120", "title": "Basic Industrial PLCs", "credits": 4,
             "prerequisites": "...", "description": "..."},
  "status": "official",
  "source": "https://...",
  "note": "...",
  "competencies": [
    {"id": "IDSY1120-01", "title": "Industrial Safety",
     "outcomes": [{"id": "IDSY1120-01.1", "text": "Mount a lock-out tag for use with a padlock."}]}
  ]
}
```

Required: `course.code`, `course.title`, `competencies[].id/title`, `outcomes[].id/text`.
Everything else is optional metadata.

## Status of each course

**official**: competency areas and learning outcomes from the TCSG state standard syllabus
(published by Athens Technical College, a TCSG college; minor typos corrected).
IDSY 1101, 1105, 1110, 1120, 1130, 1190, 1210, 1220, 1230; IDFC 1011, 1012; ELTR 1020;
ELCR 1005, 1030, 1040, 1060; AIRC 1005.

**draft**: competency areas are the topics in the official TCSG course description (from the
Georgia Piedmont Technical College catalog); the outcomes were written to fit them and still need
the official ones. MCTX 2250; AUMF 1110, 1150; IDFC 1013; ECET 1111, 1111L, 2111, 2111L.
When the official outcomes are available, replace the outcome text and set `status` to
`official`. Keep existing ids where an outcome keeps its meaning; add new ids for new outcomes.
