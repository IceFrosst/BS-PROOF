/*
 * UI checkpoint 2 (docs/ui/UPDATES-02.md): Scan or List -> Grading -> Grades -> Scan another.
 *
 * Typed scans run against the REAL backend (the List sends ManualScanRequest; the grades are
 * the committed v3 export). Photo scans need a model, so their answers are the committed real
 * example answers (docs/api/examples/), served by page.route: nothing here calls a model.
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

function example(name: string): { http_status: number; body: Record<string, unknown> } {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
}

/** Answer POST /api/scan/ with a committed example (or a status and body), after `delayMs`. */
async function answerScan(page: Page, answer: { status: number; body: unknown } | "abort", delayMs = 0) {
  const seen: Array<{ type: string; body: Buffer | null }> = [];
  await page.route("**/api/scan/", async (route: Route) => {
    if (route.request().method() !== "POST") return route.fallback();
    seen.push({ type: route.request().headers()["content-type"] ?? "", body: route.request().postDataBuffer() });
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (answer === "abort") return route.abort("failed");
    return route.fulfill({ status: answer.status, json: answer.body });
  });
  return seen;
}

const fromExample = (name: string) => {
  const e = example(name);
  return { status: e.http_status, body: e.body };
};

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

const hint = (page: Page) => page.locator("main:visible [aria-live=polite]").first();
const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const grading = (page: Page) => page.getByRole("status").filter({ hasText: "Grading your supplement…" });
const again = (page: Page) => page.getByRole("button", { name: "Scan another supplement" });
const section = (page: Page, title: string) => page.getByRole("region", { name: title, exact: true });

async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: theme }).click();
  await page.keyboard.press("Escape");
}

async function takePhoto(page: Page) {
  await page.goto("/");
  await expect(shutter(page)).toBeEnabled();
  await shutter(page).click();
}

async function typed(page: Page, supplement: string, form: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Graded supplements list" }).click();
  await page.getByRole("button", { name: /^Supplement / }).click();
  await page.getByRole("button", { name: supplement, exact: true }).click();
  await page.getByRole("button", { name: /^Form / }).click();
  await page.getByRole("button", { name: form, exact: true }).click();
  await page.getByRole("button", { name: "Search grades" }).click();
}

test.describe("photo flow", () => {
  test("shutter -> Grading (at least 2 s, no header) -> Grades: a graded and an ungraded ingredient", async ({ page }) => {
    const sent = await answerScan(page, fromExample("photo-two-ingredients"));
    await takePhoto(page);
    const started = Date.now();
    await expect(grading(page)).toBeVisible();
    await expect(page.locator("header")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 10_000 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(1900);

    // The photo went as multipart with one JPEG.
    expect(sent).toHaveLength(1);
    expect(sent[0].type).toContain("multipart/form-data");
    expect(sent[0].body!.toString("latin1")).toContain("Content-Type: image/jpeg");

    // Header: menu and profile only.
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Scan", exact: true })).toHaveCount(0);

    // About your photo: closed, then the photo and the label's facts.
    const about = page.getByRole("button", { name: "About your photo" });
    await expect(about).toHaveAttribute("aria-expanded", "false");
    await about.click();
    await expect(page.getByRole("img", { name: "Your photo of the label" })).toBeVisible();
    await expect(page.getByText("Read from your label")).toBeVisible();
    await expect(page.getByText("1 scoop (5 g)")).toBeVisible();
    await expect(page.getByText("Check these against your bottle.")).toBeVisible();

    // Your Product Grade: open, the exact static text.
    await expect(page.getByRole("button", { name: "Your Product Grade" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText("This feature is still in development.", { exact: false })).toBeVisible();

    // The draft banner is the API's method flags.
    const methodFlags = (example("photo-two-ingredients").body.evidence_v3 as { method: { flags: Array<{ text: string }> } }).method.flags;
    for (const f of methodFlags) await expect(page.getByRole("note").filter({ hasText: f.text }).first()).toBeVisible();

    // Creatine: a pile; magnesium: the notice.
    const creatine = section(page, "Creatine monohydrate");
    await expect(creatine.getByRole("group", { name: "Creatine monohydrate grades" })).toBeVisible();
    await expect(creatine.getByText(/^1 of \d+$/)).toBeVisible();
    await expect(creatine.locator("article:not([aria-hidden])")).toHaveCount(1);
    const magnesium = section(page, "Magnesium citrate");
    await expect(magnesium.getByText("Not graded yet")).toBeVisible();
    await expect(magnesium.getByText("Not being graded does not mean it doesn't work.", { exact: false })).toBeVisible();
    await expect(page.getByText("Sample data")).toHaveCount(0);

    await again(page).click();
    await expect(shutter(page)).toBeEnabled();
    await expect(hint(page)).toHaveText("Fit the back label in the frame");
  });

  test("an ingredient outside the vocabulary: the notice, and no banner when nothing is graded", async ({ page }) => {
    await answerScan(page, fromExample("photo-ingredient-not-supported"));
    await takePhoto(page);
    await expect(section(page, "Shilajit").getByText("Not graded yet")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Evidence method v3 is a draft", { exact: false })).toHaveCount(0);
  });

  test("Grading waits for a slow answer", async ({ page }) => {
    await answerScan(page, fromExample("photo-creatine-label"), 3500);
    await takePhoto(page);
    await page.waitForTimeout(3000);
    await expect(grading(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 10_000 });
  });

  for (const [name, answer, text] of [
    ["503 analyzer_unavailable", fromExample("error-photo-analyzer-unavailable"), "Photo scanning is off right now. Use the list"],
    ["not a supplement label", fromExample("photo-not-a-supplement-label"), "That doesn't look like a supplement label"],
    ["label unreadable", { status: 200, body: { status: "label_unreadable" } }, "Couldn't read the label. Try a sharper photo"],
    ["a 4xx", fromExample("error-photo-unsupported-type"), "Something went wrong. Try again"],
    ["a 500", { status: 500, body: { status: "analyzer_failed" } }, "Couldn't grade that. Try again"],
    ["a network failure", "abort", "Couldn't grade that. Try again"],
  ] as const) {
    test(`an error (${name}) returns to Scan with a message`, async ({ page }) => {
      await answerScan(page, answer);
      await takePhoto(page);
      await expect(hint(page)).toHaveText(text, { timeout: 10_000 });
      await expect(shutter(page)).toBeEnabled();
    });
  }
});

test.describe("typed flow (real backend)", () => {
  test("List -> Grading -> Grades: vitamin D3, about the selection, cards, the typed caveat", async ({ page }) => {
    await typed(page, "Vitamin D", "Vitamin D3 (cholecalciferol)");
    await expect(grading(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 30_000 });

    await page.getByRole("button", { name: "About your selection" }).click();
    await expect(page.getByText("Your input")).toBeVisible();
    await expect(page.getByText("Chosen from the list, not read from a label, so your product was not verified.")).toBeVisible();
    // Display rule 6: a typed answer never shows a read confidence or a photo.
    await expect(page.getByText("Read confidence")).toHaveCount(0);
    await expect(page.getByRole("img", { name: "Your photo of the label" })).toHaveCount(0);
    await expect(page.getByRole("note").filter({ hasText: "You typed these figures." })).toBeVisible();

    const pile = section(page, "Vitamin D3 (cholecalciferol)");
    const counter = pile.getByText(/^\d+ of 27$/);
    await expect(counter).toHaveText("1 of 27");
    await pile.getByRole("button", { name: "Next card" }).click();
    await expect(counter).toHaveText("2 of 27");
    await pile.getByRole("button", { name: "Previous card" }).click();
    await pile.getByRole("button", { name: "Previous card" }).click();
    await expect(counter).toHaveText("27 of 27");
    await expect(pile.locator("article:not([aria-hidden])")).toHaveCount(1);
  });

  test("creatine monohydrate: a letter travels with its numbers; swipes move the pile", async ({ page }) => {
    await typed(page, "Creatine", "Creatine monohydrate");
    const pile = section(page, "Creatine monohydrate");
    await expect(pile).toBeVisible({ timeout: 30_000 });
    const top = pile.locator("article:not([aria-hidden])");
    for (const term of ["95% CI", "Trials · people", "Certainty", "Basis: evidence run"]) await expect(top.getByText(term)).toBeVisible();
    await expect(top.getByText(/^Effect \(/)).toBeVisible();

    const counter = pile.getByText(/^\d+ of \d+$/);
    await expect(counter).toHaveText(/^1 of /);
    await pile.getByRole("group").scrollIntoViewIfNeeded();
    const box = (await pile.getByRole("group").boundingBox())!;
    const y = box.y + 120;
    // A short drag springs back...
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 30, y, { steps: 4 });
    await page.mouse.up();
    await expect(counter).toHaveText(/^1 of /);
    // ...a swipe past 60 px moves on.
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 120, y, { steps: 6 });
    await page.mouse.up();
    await expect(counter).toHaveText(/^2 of /);
  });

  test("a search error returns to the List with the choice kept", async ({ page }) => {
    await answerScan(page, { status: 500, body: { status: "analyzer_failed" } });
    await typed(page, "Creatine", "Creatine monohydrate");
    await expect(hint(page)).toHaveText("Couldn't grade that. Try again", { timeout: 10_000 });
    await expect(page.getByRole("button", { name: /^Form / })).toHaveText("Creatine monohydrate");
    await expect(page.getByRole("button", { name: "Search grades" })).toBeEnabled();
  });

  test("Back on Grades returns to Scan and clears the choice", async ({ page }) => {
    await typed(page, "Creatine", "Creatine monohydrate");
    await expect(again(page)).toBeVisible({ timeout: 30_000 });
    await page.goBack();
    await expect(shutter(page)).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await expect(page.getByRole("button", { name: /^Supplement / })).toHaveText("Select supplement");
  });
});

test.describe("motion and accessibility", () => {
  test("reduced motion: the pile moves at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await typed(page, "Creatine", "Creatine monohydrate");
    const pile = section(page, "Creatine monohydrate");
    await expect(pile).toBeVisible({ timeout: 30_000 });
    await pile.getByRole("button", { name: "Next card" }).click();
    await expect(pile.getByText(/^2 of /)).toBeVisible({ timeout: 100 });
  });

  test("Grading and Grades have no detectable violations, light and dark", async ({ page }) => {
    await answerScan(page, fromExample("photo-two-ingredients"), 1500);
    for (const theme of ["Light", "Dark"] as const) {
      await page.goto("/");
      await setTheme(page, theme);
      await expect(shutter(page)).toBeEnabled();
      await shutter(page).click();
      await expect(grading(page)).toBeVisible();
      await axe(page);
      await page.getByRole("button", { name: "About your photo" }).click({ timeout: 10_000 });
      await axe(page);
    }
  });
});

/* Phone first: at each size, nothing scrolls sideways and the pile fits the column. */
for (const size of [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`Grades holds at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await answerScan(page, fromExample("photo-two-ingredients"));
    await takePhoto(page);
    const pile = section(page, "Creatine monohydrate").getByRole("group");
    await expect(pile).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "About your photo" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    const box = (await pile.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.height).toBeGreaterThanOrEqual(424);
    const scroller = page.getByRole("main", { name: "Your grades" });
    expect(await scroller.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}
