import { test, expect, type Page } from "@playwright/test";
async function addRichWord(page: Page) {
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("mitigate");
  await page.getByRole("button", { name: "Use + add context" }).click();
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByRole("status")).toHaveText("Word saved");
  await page.getByRole("navigation").getByRole("button", { name: "Practice" }).click();
}
const modes = [
  { name: "Classic flashcards", answer: "", self: true },
  { name: "Reverse recall", answer: "mitigate", self: false },
  { name: "Spelling challenge", answer: "mitigate", self: false },
  { name: "Paraphrasing", answer: "alleviate", self: true },
  { name: "Context completion", answer: "mitigate", self: false },
  { name: "Word families", answer: "mitigation", self: false },
  { name: "Writing activation", answer: "We must mitigate these risks.", self: true },
  { name: "Mixed challenge", answer: "", self: true },
];
for (const mode of modes)
  test("complete " + mode.name, async ({ page }) => {
    await addRichWord(page);
    await page.getByRole("button", { name: new RegExp(mode.name, "i") }).click();
    if (mode.answer) {
      await page.getByLabel("Your answer", { exact: true }).fill(mode.answer);
      await page.getByRole("button", { name: "Check / compare" }).click();
    } else await page.getByRole("button", { name: "Reveal answer" }).click();
    if (mode.self) await page.getByRole("button", { name: /3 Good/ }).click();
    else {
      await expect(page.getByText("CORRECT", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: /Record & continue/ }).click();
    }
    await expect(page.getByTestId("session-complete")).toBeVisible();
  });
test("SAT contextual choices reveal explanations and persist attempts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("button", { name: "Practice" }).click();
  const pack = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: "Words in context", exact: true }) });
  await pack.getByRole("button", { name: "Add 8 words" }).click();
  await expect(pack.getByRole("button", { name: /Study 8 words/ })).toBeVisible();
  await pack.getByRole("button", { name: /Study 8 words/ }).click();
  const choices = page.getByRole("group", { name: "Choose an answer" });
  await expect(choices.getByRole("button")).toHaveCount(4);
  await choices.getByRole("button").first().click();
  await expect(page.getByText("Why this answer fits")).toBeVisible();
  await page.getByRole("button", { name: /Record & continue/ }).click();
  await expect(page.getByTestId("session-position")).toContainText("2 of");
});
test("capture draft survives navigating away and search focuses the library input", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("English word or phrase", { exact: true }).fill("coherent");
  await page.getByLabel("Translation or meaning", { exact: true }).fill("logical");
  await page.getByRole("navigation").getByRole("button", { name: "Practice" }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Today" }).click();
  await expect(page.getByLabel("English word or phrase", { exact: true })).toHaveValue("coherent");
  await expect(page.getByLabel("Translation or meaning", { exact: true })).toHaveValue("logical");
  await page.getByRole("button", { name: "Search vocabulary", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Search vocabulary" })).toBeFocused();
});
test("recover from damaged indexedDB records without loading normal workspace", async ({
  page,
}) => {
  await page.goto("/");
  for (const [term, meaning] of [
    ["alpha", "first"],
    ["beta", "second"],
  ]) {
    await page.getByLabel("English word or phrase", { exact: true }).fill(term);
    await page.getByLabel("Translation or meaning", { exact: true }).fill(meaning);
    await page.getByRole("button", { name: "Save word" }).click();
    await expect(page.getByRole("status")).toHaveText("Word saved");
  }
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("lexora", 2);
      open.onsuccess = () => {
        const db = open.result,
          tx = db.transaction("reviews", "readwrite");
        tx.objectStore("reviews").clear();
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      open.onerror = () => reject(open.error);
    });
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Restore local snapshot" })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Restore local snapshot" }).click();
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await expect(page.getByRole("button", { name: /alpha first/ })).toBeVisible();
});
