import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, INSTRUCTOR, signIn } from "./helpers";

test("an instructor creates, edits, publishes, archives and restores a course", async ({ page }, testInfo) => {
  const title = `Test course ${testInfo.project.name} ${Date.now()}`;
  await signIn(page, INSTRUCTOR);
  await expect(page).toHaveURL(/\/dashboard$/);

  // Create, with a mistake first.
  await page.getByRole("link", { name: "+ New course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "New course" })).toBeVisible();
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByText("Enter a course code, for example IDSY 1101.")).toBeVisible();
  await page.getByLabel("Course code").fill("TEST 1001");
  await page.getByLabel("Course title").fill(title);
  await page.getByLabel("Term (optional)").fill("Spring 2027");
  await page.getByRole("button", { name: "Create course" }).click();

  // New courses start as drafts.
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Draft", exact: true })).toBeVisible();
  await expectNoAxeViolations(page);

  // Edit.
  await page.getByLabel("Course title").fill(`${title} (edited)`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: `${title} (edited)` })).toBeVisible();

  // Publish, then it shows as published on the dashboard.
  await page.getByRole("button", { name: "Publish course" }).click();
  await expect(page.getByRole("heading", { name: "Published", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Dashboard" }).click();
  const card = page.getByRole("link", { name: new RegExp(`${title} \\(edited\\)`) });
  await expect(card).toBeVisible();
  await expect(card.getByText("Published")).toBeVisible();
  await expectNoAxeViolations(page);

  // Archive: it leaves the dashboard and appears under Archived.
  await card.click();
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("heading", { name: "Archived", exact: true })).toBeVisible();
  await page.goto("/courses");
  const archived = page.getByRole("region", { name: "Archived" });
  await expect(archived.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // Restore as a draft.
  await archived.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("button", { name: "Restore as draft" }).click();
  await expect(page.getByRole("heading", { name: "Draft", exact: true })).toBeVisible();
});

test("a course id that does not exist shows not found", async ({ page }) => {
  await signIn(page, INSTRUCTOR);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/courses/01900000-0000-7000-8000-000000000000");
  await expect(page.getByText(/could not be found|not found/i).first()).toBeVisible();
});
