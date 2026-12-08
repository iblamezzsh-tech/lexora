import { test, expect } from "@playwright/test";
test("external translation is opt-in, editable and attributed", async ({ page }) => {
  await page.route("https://api.mymemory.translated.net/get?**", (route) =>
    route.fulfill({
      json: { responseStatus: 200, responseData: { translatedText: "kamaytirmoq" } },
    }),
  );
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("mitigate");
  await page.getByRole("button", { name: "Find Uzbek / Russian translation" }).click();
  await page.getByRole("button", { name: "Uzbek", exact: true }).click();
  await expect(page.getByText("Uzbek suggestion", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Use translation" }).click();
  await expect(page.getByLabel("Translation or meaning", { exact: true })).toHaveValue(
    "kamaytirmoq",
  );
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.getByRole("button", { name: /mitigate kamaytirmoq/ }).click();
  await expect(page.getByLabel("Uzbek translation", { exact: true })).toHaveValue("kamaytirmoq");
  await expect(page.getByLabel("Source", { exact: true })).toHaveValue(/MyMemory/);
});
