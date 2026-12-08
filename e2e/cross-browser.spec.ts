import { test, expect } from "@playwright/test";
test("cross-browser capture and persistence", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await page.getByLabel("English word or phrase", { exact: true }).fill("resilience");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("ability to recover");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.reload();
  await expect(page.getByRole("button", { name: /resilience ability to recover/ })).toBeVisible();
});
