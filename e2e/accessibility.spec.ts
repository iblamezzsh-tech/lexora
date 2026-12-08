import { test, expect } from "@playwright/test";
import axe from "axe-core";
test("workspace and word editor pass core automated accessibility rules", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  const check = async () => {
    await page.addScriptTag({ content: axe.source });
    const violations = await page.evaluate(async () => {
      const engine = (window as unknown as { axe: typeof axe }).axe;
      const result = await engine.run(document, {
        runOnly: {
          type: "rule",
          values: [
            "label",
            "button-name",
            "link-name",
            "aria-hidden-focus",
            "aria-valid-attr",
            "aria-valid-attr-value",
            "html-has-lang",
            "landmark-one-main",
            "image-alt",
            "duplicate-id-aria",
          ],
        },
      });
      return result.violations.map((v) => ({ rule: v.id, nodes: v.nodes.map((n) => n.target) }));
    });
    expect(violations).toEqual([]);
  };
  await check();
  await page
    .getByRole("button", { name: /Add word/ })
    .first()
    .click();
  await expect(page.getByRole("dialog", { name: "Capture a word" })).toBeVisible();
  await check();
});
