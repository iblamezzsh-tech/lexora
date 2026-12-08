import { expect, test } from "@playwright/test";
test("capture, persist, recall, and resume", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await page.getByLabel("English word or phrase", { exact: true }).fill("allocate");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("assign resources");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.reload();
  await expect(page.getByRole("button", { name: /allocate assign resources/ })).toBeVisible();
  await page.getByRole("button", { name: /Start learning/ }).click();
  await expect(page.getByRole("heading", { name: "allocate", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await expect(page.getByRole("heading", { name: "assign resources" })).toBeVisible();
  await page.getByRole("button", { name: /3 Good/ }).click();
  await expect(page.getByTestId("session-complete")).toBeVisible();
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(page.getByText(/TODAY.S GOAL/i).first()).toBeVisible();
});
test("starter pack, filtering, theme persistence and responsive width", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Preview words" }).click();
  await expect(page.getByText("Academic essentials.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add 20 words" }).click();
  await expect(page.getByRole("status")).toHaveText("Academic essentials added");
  await page.getByRole("navigation").getByRole("button", { name: "Vocabulary" }).click();
  await page.getByRole("textbox", { name: "Search vocabulary" }).fill("mitigate");
  await expect(page.getByText("1 results")).toBeVisible();
  const previous = await page.locator("html").getAttribute("data-theme");
  const theme = previous === "dark" ? "light" : "dark";
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("offline reload preserves saved vocabulary after app shell is ready", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("resilient");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("able to recover");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await expect(page.getByRole("button", { name: /resilient able to recover/ })).toBeVisible();
  await context.setOffline(false);
});
test("wrong recall is retried and unfinished review survives reload", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("mitigate");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("reduce");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.getByRole("button", { name: /Start learning/ }).click();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: /1 Again/ }).click();
  await expect(page.getByTestId("session-position").filter({ hasText: "2 of 2" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /Continue session/ }).click();
  await expect(page.getByTestId("session-position").filter({ hasText: "2 of 2" })).toBeVisible();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: /3 Good/ }).click();
  await expect(page.getByTestId("session-complete")).toBeVisible();
});
test("dictionary selection is editable and keeps the source", async ({ page }) => {
  await page.route("https://api.dictionaryapi.dev/api/v2/entries/en/allocate", (route) =>
    route.fulfill({
      json: [
        {
          phonetic: "/ˈæləkeɪt/",
          sourceUrls: ["https://en.wiktionary.org/wiki/allocate"],
          meanings: [
            { partOfSpeech: "verb", definitions: [{ definition: "Assign for a purpose" }] },
          ],
        },
      ],
    }),
  );
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("allocate");
  await page.getByRole("button", { name: /Look up English definition/ }).click();
  await page.getByRole("button", { name: /Assign for a purpose/ }).click();
  await expect(page.getByLabel("Translation or meaning", { exact: true })).toHaveValue(
    "Assign for a purpose",
  );
  await page.getByLabel("Translation or meaning", { exact: true }).fill("ajratmoq");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.getByRole("button", { name: /allocate ajratmoq/ }).click();
  await expect(page.getByRole("dialog", { name: "Edit vocabulary" })).toBeVisible();
  await expect(page.locator("textarea[data-field=source]")).toHaveValue(/Free Dictionary API/);
});

test("collection membership and variants can be edited and persist", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("organise");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("arrange");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.getByRole("navigation").getByRole("button", { name: "Collections" }).click();
  await page.getByLabel("New collection").fill("IELTS");
  await page.getByRole("button", { name: "Create collection" }).click();
  await expect(page.getByRole("heading", { name: "IELTS", exact: true })).toBeVisible();
  await page.getByLabel("New collection").fill("SAT");
  await page.getByRole("button", { name: "Create collection" }).click();
  await expect(page.getByRole("heading", { name: "SAT", exact: true })).toBeVisible();
  await page.getByRole("navigation").getByRole("button", { name: "Vocabulary" }).click();
  await page.getByRole("button", { name: /organise arrange/ }).click();
  await page.getByRole("checkbox", { name: "IELTS", exact: true }).check();
  await page.getByRole("checkbox", { name: "SAT", exact: true }).check();
  await page.getByLabel("Accepted word forms", { exact: true }).fill("organize");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /organise arrange/ }).click();
  await expect(page.getByRole("checkbox", { name: "IELTS", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "SAT", exact: true })).toBeChecked();
  await expect(page.getByLabel("Accepted word forms", { exact: true })).toHaveValue("organize");
});

test("committed vocabulary is reflected in a second browser tab", async ({ page, context }) => {
  await page.goto("/");
  const second = await context.newPage();
  await second.goto("/");
  await expect(second.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await page.getByLabel("English word or phrase", { exact: true }).fill("coherent");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("logical");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await expect(second.getByRole("button", { name: /coherent logical/ })).toBeVisible();
});
