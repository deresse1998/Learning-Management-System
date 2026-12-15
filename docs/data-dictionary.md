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

Login details (password hash, sessions) arrive in Phase 2 step 4.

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
| status | INVITED, ACTIVE, DEACTIVATED | Default INVITED |
| department_id | uuid, optional | Must be a department of the same organization |
| campus_id | uuid, optional | Must be a campus of the same organization |
| external_id | text, optional | Student or employee number; unique within the organization |
| joined_at | timestamp, optional | When the invitation was accepted |

## Who can see which rows (Row-Level Security)

Row-Level Security is on and forced for every table (ADR 0009). The app's
login role has no table rights of its own; it works through one of two roles.

**Organization work** (`lms_app`, via `withOrganizationMember` or `withTenant`):

| Table | Visible and changeable inside an organization |
| --- | --- |
| organizations | Only the current organization (read and update) |
| organization_settings | Only the current organization's settings (read and update) |
| departments, campuses, memberships | Only the current organization's rows (read, add, change, delete) |
| users | Only members of the current organization (read only) |
| user_profiles | Only members of the current organization (read and update) |

With no organization set, nothing is visible.

**Platform work** (`lms_platform`, via `withPlatform`, `src/core/` only): every
row, through policies named `platform_access`. Used for sign-in look-ups,
platform administration and the demo seed.

## Deleting

Deleting an organization deletes its settings, departments, campuses and
memberships, and nothing that belongs to any other organization. Users are kept,
because they may belong to other organizations. Deleting a department or campus
that members still use is refused.
