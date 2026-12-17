# Database dictionary

Every table, column and rule in the LMS database. The source of truth is
`prisma/schema.prisma` plus `prisma/migrations/`; this file explains them in
plain words and is updated in the same pull request as any schema change.

General rules for every tenant table (ADR 0002):

- `id` is a UUID (version 7, so IDs sort by creation time).
- `organization_id` says which organization owns the row.
- Links between tenant tables include `organization_id`, so the database
  itself refuses a link into another organization.
- `created_at` and `updated_at` are set automatically (UTC).

## organizations

One row per tenant (college, company, training center).

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id | uuid | Primary key |
| slug | text | Unique short web name: lowercase letters, digits and hyphens |
| name | text | Display name |
| status | ACTIVE, SUSPENDED, ARCHIVED | Default ACTIVE |
| markets | list of HIGHER_EDUCATION, TECHNICAL_EDUCATION, CORPORATE, WORKFORCE | Which markets' features the organization uses |
| logo_url | text, optional | Branding logo |
| primary_color | text, optional | Brand color, must be `#RRGGBB` |
| is_demo | boolean | True for made-up demonstration organizations |

## organization_settings

One row per organization; deleted with it.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| organization_id | uuid | Primary key and link to organizations |
| timezone | text | Default America/New_York |
| locale | text | Default en-US |
| data_retention_days | integer, optional | How long to keep records; empty = until deleted |

## departments

Departments, schools, divisions or business units. Can be nested.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| parent_id | uuid, optional | Parent department in the same organization; not itself |
| name | text | Unique within the organization |
| code | text, optional | Short code such as IND |

## campuses

Campuses, plants, sites or training locations.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| name | text | Unique within the organization |
| city, region | text, optional | Location; region = state or province |
| timezone | text, optional | Empty = the organization's timezone |

## users

A person's login identity. Not tied to one organization: a person can belong
to several through memberships, and an organization only sees users who are
its members (ADR 0008).

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id | uuid | Primary key |
| email | text | Unique, stored in lowercase |
| email_verified_at | timestamp, optional | When the email was confirmed |
| status | ACTIVE, DEACTIVATED | A deactivated user cannot log in anywhere |
| password_hash | text, optional | scrypt hash of the password, never the password itself; empty = cannot sign in with a password |
| password_set_at | timestamp, optional | When the password was last set |

## user_profiles

| Column | Type | Rules and meaning |
| --- | --- | --- |
| user_id | uuid | Primary key and link to users; deleted with the user |
| first_name, last_name | text | Required |
| display_name, phone, avatar_url | text, optional | |
| locale | text, optional | Empty = the organization's locale |

## memberships

A user's place in one organization.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| user_id | uuid | The person; one membership per person per organization |
| status | INVITED, ACTIVE, DEACTIVATED | Default INVITED; only ACTIVE members can sign in |
| role | ADMIN, INSTRUCTOR, STUDENT | Default STUDENT. Admins manage every course in the organization; instructors manage the courses they teach |
| department_id | uuid, optional | Must be a department of the same organization |
| campus_id | uuid, optional | Must be a campus of the same organization |
| external_id | text, optional | Student or employee number; unique within the organization |
| joined_at | timestamp, optional | When the invitation was accepted |

## sessions

One row per signed-in browser. Deleted at sign-out; ignored after it expires.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id | uuid | Primary key |
| token_hash | text | Unique SHA-256 hash of the random token in the browser cookie (the token itself is never stored) |
| user_id | uuid | Who is signed in |
| organization_id | uuid | The organization this session works in; the person must be an active member |
| expires_at | timestamp | 14 days after sign-in |

## courses

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| code | text | Short course code, for example IDSY 1101; cannot be blank |
| title | text | Cannot be blank |
| description | text | Shown to students; may be empty |
| term | text | For example Spring 2027; may be empty |
| status | DRAFT, PUBLISHED, ARCHIVED | Default DRAFT. Students see only published courses (from build step 3) |
| created_by_id | uuid, optional | Who created it |
| published_at | timestamp, optional | First time it was published |
| archived_at | timestamp, optional | When it was archived; cleared on restore |

## course_members

Who teaches or takes a course.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| course_id | uuid | A course of the same organization |
| user_id | uuid | Must be a member of the same organization (the database refuses anyone else) |
| role | INSTRUCTOR, STUDENT | The person's part in the course; one row per person per course |

## course_modules

The weeks or units of a course, in order.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| course_id | uuid | A course of the same organization |
| title | text | Cannot be blank, for example "Module 1: Safety" |
| position | integer | Order in the course; the instructor moves modules up and down |
| is_published | true/false | Default false. Students see only published modules (from build step 3) |

## lessons

One page of teaching inside a module.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| course_id | uuid | The lesson's course |
| module_id | uuid | Must be a module of the same course (the database refuses any other) |
| title | text | Cannot be blank |
| topic | text | Optional heading; lessons next to each other with the same topic are grouped under it |
| body | text | Plain text students read; may be empty |
| position | integer | Order in the module |
| is_published | true/false | Default false. Students see a lesson only when it, its module and the course are all published |

## course_files

The course file library: each uploaded file once, ready to use in any lesson of the course.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| course_id | uuid | A course of the same organization |
| original_name | text | The file name as uploaded, shown to people |
| storage_key | text | Unique path of the file under the uploads folder (organization/course/random id); never shown |
| mime_type | text | Decided from the file extension; only PDF, Word, PowerPoint, Excel, CSV, text, pictures, video and audio are accepted |
| size_bytes | big integer | Size of the file; never negative |
| uploaded_by_id | uuid, optional | Who uploaded it |

## lesson_files

Which course files a lesson shows, and in what order.

| Column | Type | Rules and meaning |
| --- | --- | --- |
| id, organization_id | uuid | See general rules |
| course_id | uuid | The lesson and the file must both belong to this course (the database refuses a file from another course) |
| lesson_id | uuid | The lesson |
| file_id | uuid | The file; one row per file per lesson |
| position | integer | Order on the lesson page |

## Deleting

Deleting an organization deletes its settings, departments, campuses,
memberships, sessions and courses, and nothing that belongs to any other organization. Users are kept,
because they may belong to other organizations. Deleting a department or campus
that members still use is refused. Deleting a course deletes its course
members, modules, lessons and file records. In the app, only an empty module can be
deleted, deleting a lesson keeps its files in the course file library, and a file
that a lesson still uses cannot be deleted. In the app, courses are archived, never deleted.
