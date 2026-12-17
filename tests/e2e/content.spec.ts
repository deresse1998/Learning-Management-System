import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, INSTRUCTOR, signIn } from "./helpers";

// A tiny but real PDF, so the browser can show it.
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

test("an instructor builds a lesson with modules, topics and uploaded files", async ({ page }, testInfo) => {
  const stamp = `${testInfo.project.name} ${Date.now()}`;
  await signIn(page, INSTRUCTOR);
  await expect(page).toHaveURL(/\/dashboard$/);

  // A fresh course to work in.
  await page.goto("/courses/new");
  await page.getByLabel("Course code").fill("TEST 2001");
  await page.getByLabel("Course title").fill(`Content course ${stamp}`);
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Content course ${stamp}` })).toBeVisible();

  // Two modules, then put the second one first.
  await page.getByLabel("New module title").fill("Week 1: Safety");
  await page.getByRole("button", { name: "+ Add module" }).click();
  await expect(page.getByRole("heading", { level: 3, name: "Week 1: Safety" })).toBeVisible();
  await page.getByLabel("New module title").fill("Week 0: Welcome");
  await page.getByRole("button", { name: "+ Add module" }).click();
  await expect(page.getByRole("heading", { level: 3, name: "Week 0: Welcome" })).toBeVisible();
  await page.getByRole("button", { name: "Move Week 0: Welcome up" }).click();
  await expect(page.getByRole("heading", { level: 3 }).first()).toHaveText("Week 0: Welcome");

  // Upload to the course file library.
  const course = page.url();
  await page.locator('input[type="file"]').first().setInputFiles([
    { name: "Shop rules.pdf", mimeType: "application/pdf", buffer: PDF },
    { name: "Sign-off sheet.docx", mimeType: "application/octet-stream", buffer: Buffer.from("PK test docx") },
  ]);
  const files = page.getByRole("region", { name: "Course files" });
  await expect(files.getByText("Shop rules.pdf")).toBeVisible();
  await expect(files.getByText("Sign-off sheet.docx")).toBeVisible();
  await expectNoAxeViolations(page);

  // A file type that is not allowed is refused with a clear message.
  await page.locator('input[type="file"]').first().setInputFiles({ name: "page.html", mimeType: "text/html", buffer: Buffer.from("<b>x</b>") });
  await expect(page.getByText("That kind of file cannot be uploaded", { exact: false })).toBeVisible();

  // Add a lesson; it opens the lesson editor.
  await page.getByLabel("New lesson in Week 1: Safety").fill("Lockout tagout");
  await page.getByRole("button", { name: "+ Add lesson" }).nth(1).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lockout tagout" })).toBeVisible();

  await page.getByLabel("Topic heading (optional)").fill("Electrical safety");
  await page.getByLabel("What students read on this page").fill("Read the shop rules before class.\n\nBring the signed sheet.");
  await page.getByRole("button", { name: "Save lesson" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  // Attach both course files, then publish.
  await page.getByRole("checkbox", { name: "Shop rules.pdf" }).check();
  await page.getByRole("checkbox", { name: "Sign-off sheet.docx" }).check();
  await page.getByRole("button", { name: "Add selected files" }).click();
  await expect(page.getByRole("button", { name: "Remove Shop rules.pdf from this lesson" })).toBeVisible();
  await page.getByRole("button", { name: "Publish lesson" }).click();
  await expect(page.getByText("Students will see this lesson only when its module and the course are published too.")).toBeVisible();
  await expectNoAxeViolations(page);

  // Preview: the PDF shows in the page, and every file can be downloaded.
  await page.getByRole("link", { name: "Preview as student" }).click();
  await expect(page).toHaveURL(/\/preview$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lockout tagout" })).toBeVisible();
  await expect(page.getByText("Bring the signed sheet.", { exact: true })).toBeVisible();
  await expect(page.locator('iframe[title="Shop rules.pdf"]')).toBeVisible();
  const download = page.getByRole("link", { name: "Download Sign-off sheet.docx" });
  const href = await download.getAttribute("href");
  const response = await page.request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(await response.text()).toBe("PK test docx");
  await expectNoAxeViolations(page);

  // The course page shows the lesson under its topic, with 2 files.
  await page.goto(course);
  await expect(page.getByText("Topic: Electrical safety")).toBeVisible();
  await expect(page.getByRole("link", { name: /Lockout tagout\s*2 files\s*Published/ })).toBeVisible();

  // Signed-out visitors cannot open the file.
  const anonymous = await page.context().browser()!.newContext();
  const blocked = await anonymous.request.get(new URL(href!, page.url()).toString());
  expect(blocked.status()).toBe(401);
  await anonymous.close();
});
