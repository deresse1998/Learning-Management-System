import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, INSTRUCTOR, signIn, STUDENT } from "./helpers";

test("private pages send signed-out visitors to the sign-in page", async ({ page }) => {
  for (const path of ["/dashboard", "/courses", "/courses/new", "/learn"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("a wrong password shows a message and does not sign in", async ({ page }) => {
  await signIn(page, "nobody@demo-college.example.edu", "not-the-password");
  await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toHaveText(
    "That email and password do not match an active account.",
  );
  await expect(page).toHaveURL(/\/login$/);
});

test("an instructor signs in to the dashboard and signs out", async ({ page }) => {
  await signIn(page, INSTRUCTOR);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome, Jordan" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("a student lands in the student portal and cannot open instructor pages", async ({ page }) => {
  await signIn(page, STUDENT);
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome, Sam" })).toBeVisible();
  for (const path of ["/dashboard", "/courses", "/courses/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/learn$/);
  }
});

test("sign-in page has no accessibility violations, light and dark", async ({ page }) => {
  await page.goto("/login");
  await expectNoAxeViolations(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  await expectNoAxeViolations(page);
});
