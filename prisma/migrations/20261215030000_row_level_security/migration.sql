-- Phase 2 step 3: organization isolation with PostgreSQL Row-Level Security.
-- See docs/decisions/0009-row-level-security.md.
--
-- How it works:
-- * The app reads and writes one organization's data inside a transaction that
--   sets app.organization_id and switches to the lms_app role
--   (src/core/tenant.ts). lms_app is not the table owner, so every policy
--   below applies to it.
-- * If app.organization_id is not set, the policies match no rows: deny by default.
-- * Platform code that must work across organizations (sign-in lookups,
--   migrations, demo seed) runs as the connecting owner role instead.

-- 1. The restricted role the app switches to for organization work.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lms_app') THEN
    CREATE ROLE lms_app NOLOGIN;
  END IF;
END
$$;
GRANT lms_app TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO lms_app;

-- 2. The current organization, or NULL when none is set.
CREATE OR REPLACE FUNCTION app_current_organization_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.organization_id', true), '')::uuid $$;
GRANT EXECUTE ON FUNCTION app_current_organization_id() TO lms_app;

-- 3. What lms_app may do on each table (Row-Level Security narrows it further).
GRANT SELECT, UPDATE ON "organizations" TO lms_app;
GRANT SELECT, UPDATE ON "organization_settings" TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "departments", "campuses", "memberships" TO lms_app;
GRANT SELECT ON "users" TO lms_app;
GRANT SELECT, UPDATE ON "user_profiles" TO lms_app;

-- 4. Policies.
ALTER TABLE "organizations" ENABLE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON "organizations"
  USING ("id" = app_current_organization_id())
  WITH CHECK ("id" = app_current_organization_id());

ALTER TABLE "organization_settings" ENABLE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON "organization_settings"
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

ALTER TABLE "departments" ENABLE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON "departments"
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

ALTER TABLE "campuses" ENABLE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON "campuses"
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

ALTER TABLE "memberships" ENABLE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON "memberships"
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

-- Users and profiles belong to no single organization: an organization sees
-- only the people who are its members.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_of_current_organization ON "users"
  USING (EXISTS (
    SELECT 1 FROM "memberships" m
    WHERE m."user_id" = "users"."id"
      AND m."organization_id" = app_current_organization_id()
  ));

ALTER TABLE "user_profiles" ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_of_current_organization ON "user_profiles"
  USING (EXISTS (
    SELECT 1 FROM "memberships" m
    WHERE m."user_id" = "user_profiles"."user_id"
      AND m."organization_id" = app_current_organization_id()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM "memberships" m
    WHERE m."user_id" = "user_profiles"."user_id"
      AND m."organization_id" = app_current_organization_id()
  ));
