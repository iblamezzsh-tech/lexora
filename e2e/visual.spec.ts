import { test, expect } from "@playwright/test";
import axe from "axe-core";
test("review representative pages in both themes and check layout", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  await page.getByRole("button", { name: /Add 20 words/ }).click();
  await expect(page.getByRole("status")).toHaveText("Academic essentials added");
  async function capture(name: string) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
    });
    await expect(page.getByRole("main")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      )
      .toBe(true);
    const shot = await page.screenshot({ type: "jpeg", quality: 70, animations: "disabled" });
    await info.attach(name, { body: shot, contentType: "image/jpeg" });
    if (
      process.env.LEXORA_CAPTURE_LOGS === "1" &&
      ["today", "practice", "progress", "today-alt"].includes(name)
    ) {
      const payload = shot.toString("base64");
      for (let i = 0; i < payload.length; i += 5000)
        console.log(
          "LEXORA_VISUAL:" +
            info.project.name +
            ":" +
            name +
            ":" +
            i / 5000 +
            ":" +
            payload.slice(i, i + 5000),
        );
      console.log("LEXORA_VISUAL_END:" + info.project.name + ":" + name + ":" + payload.length);
    }
    await page.addScriptTag({ content: axe.source });
    const issues = await page.evaluate(async () => {
      const engine = (window as unknown as { axe: typeof axe }).axe;
      const result = await engine.run(document, {
        runOnly: { type: "rule", values: ["color-contrast"] },
      });
      return result.violations.flatMap((v) =>
        v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      );
    });
    console.log("LEXORA_CONTRAST:" + info.project.name + ":" + name + ":" + JSON.stringify(issues));
    expect.soft(issues, name + " contrast violations").toEqual([]);
  }
  const headings: Record<string, RegExp> = {
    Today: /Make words yours/,
    Vocabulary: /Vocabulary/,
    Practice: /Train your memory/,
    Progress: /Evidence of progress/,
    Collections: /Collections/,
    Settings: /Settings/,
  };
  async function visit(section: string, suffix = "") {
    await page.getByRole("navigation").getByRole("button", { name: section }).click();
    await expect(page.getByRole("heading", { level: 1, name: headings[section] })).toBeVisible();
    await expect(page.locator(".page-skeleton")).toHaveCount(0);
    await capture(section.toLowerCase() + suffix);
  }
  await expect(page.getByRole("status")).not.toBeVisible({ timeout: 8000 });
  await capture("today");
  for (const section of ["Vocabulary", "Practice", "Progress", "Collections", "Settings"])
    await visit(section);
  await page.getByRole("navigation").getByRole("button", { name: "Today" }).click();
  await expect(page.getByRole("heading", { name: "Make words yours." })).toBeVisible();
  const theme = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    theme === "dark" ? "light" : "dark",
  );
  await capture("today-alt");
  for (const section of ["Vocabulary", "Practice", "Progress", "Collections", "Settings"])
    await visit(section, "-alt");
});
