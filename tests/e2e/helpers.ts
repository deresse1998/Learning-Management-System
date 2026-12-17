import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Demo accounts from prisma/demo-data.ts. They can sign in only when the
// database was seeded with DEMO_PASSWORD set (see docs/development.md).
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo-only-password";
export const INSTRUCTOR = "instructor@demo-college.example.edu";
export const STUDENT = "student1@demo-college.example.edu";

export async function signIn(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}
