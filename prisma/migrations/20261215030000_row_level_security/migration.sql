-- Phase 2 step 3: organization isolation with PostgreSQL Row-Level Security.
-- See docs/decisions/0009-row-level-security.md.
--
-- Three database roles, none of which can bypass Row-Level Security:
--
-- * lms_app       Organization work. Sees and changes only the rows of the
--                 organization named in app.organization_id. Deny by default.
-- * lms_platform  Platform work that must cross organizations (sign-in
--                 look-ups, platform administration, demo seed). Only code in
--                 src/core/ may use it.
-- * the app's login role (created per environment by `npm run db:app-role`)
--                 Holds both roles above but does NOT inherit their rights
--                 (NOINHERIT), so a query outside withTenant or withPlatform
--                 has no table access at all.
--
-- Row-Level Security is FORCED, so even the table owner is limited by the
-- policies. Only a PostgreSQL superuser bypasses them; the app must never
-- connect as one (the app checks this at start-up in production).

-- 1. Roles.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lms_app') THEN
    CREATE ROLE lms_app NOLOGIN NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lms_platform') THEN
    CREATE ROLE lms_platform NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;
-- The migration user may switch into both roles (used by the demo seed and tests).
GRANT lms_app, lms_platform TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO lms_app, lms_platform;

-- 2. The current organization, or NULL when none is set.
CREATE OR REPLACE FUNCTION app_current_organization_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.organization_id', true), '')::uuid $$;
GRANT EXECUTE ON FUNCTION app_current_organization_id() TO lms_app, lms_platform;

-- 3. Table rights (Row-Level Security narrows them further).
GRANT SELECT, UPDATE ON "organizations" TO lms_app;
GRANT SELECT, UPDATE ON "organization_settings" TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "departments", "campuses", "memberships" TO lms_app;
GRANT SELECT ON "users" TO lms_app;
GRANT SELECT, UPDATE ON "user_profiles" TO lms_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  "organizations", "organization_settings", "departments", "campuses",
  "memberships", "users", "user_profiles"
  TO lms_platform;

-- 4. Turn on and force Row-Level Security on every table.
ALTER TABLE "organizations"         ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "organization_settings" ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "departments"           ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "campuses"              ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "memberships"           ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "users"                 ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE "user_profiles"         ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;

-- 5. Organization policies (lms_app).
CREATE POLICY organization_isolation ON "organizations" TO lms_app
  USING ("id" = app_current_organization_id())
  WITH CHECK ("id" = app_current_organization_id());

CREATE POLICY organization_isolation ON "organization_settings" TO lms_app
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

CREATE POLICY organization_isolation ON "departments" TO lms_app
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

CREATE POLICY organization_isolation ON "campuses" TO lms_app
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

CREATE POLICY organization_isolation ON "memberships" TO lms_app
  USING ("organization_id" = app_current_organization_id())
  WITH CHECK ("organization_id" = app_current_organization_id());

-- Users and profiles belong to no single organization: an organization sees
-- only the people who are its members.
CREATE POLICY organization_isolation ON "users" TO lms_app
  USING (EXISTS (
    SELECT 1 FROM "memberships" m
    WHERE m."user_id" = "users"."id"
      AND m."organization_id" = app_current_organization_id()
  ));

CREATE POLICY organization_isolation ON "user_profiles" TO lms_app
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

-- 6. Platform policies (lms_platform): explicit, named, cross-organization access.
CREATE POLICY platform_access ON "organizations"         TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "organization_settings" TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "departments"           TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "campuses"              TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "memberships"           TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "users"                 TO lms_platform USING (true) WITH CHECK (true);
CREATE POLICY platform_access ON "user_profiles"         TO lms_platform USING (true) WITH CHECK (true);
