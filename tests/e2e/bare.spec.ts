/*
 * The bare frontend (founder 2026-11-30: scrap everything, rebuild feature by feature).
 * One page; it renders and has no automatically detectable accessibility violations.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/* axe is CPU-heavy; a timeout here reads as an accessibility failure, which is
 * the wrong alarm, so give the scans room (measured 2026-08-24). */
test.describe.configure({ timeout: 120_000 });

test("/ shows the bare page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main#main-content")).toHaveText("Hi, this is BSProof");
});

test("/ has no automatically detectable accessibility violations", async ({ page }) => {
  await page.goto("/");
  await page.locator("main#main-content").waitFor();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});
