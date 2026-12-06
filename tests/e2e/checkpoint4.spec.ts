/*
 * UI checkpoint 4 (docs/ui/UPDATES-04.md): the app-opening screen (first visit only, at least
 * 2.4 s, no camera request, reduced motion, storage fallbacks) and How it works (the menu
 * entry from every screen with the header, its highlight, the panels' initial states, the
 * grid against the signed matrix), both themes, phone sizes. Every other spec starts with the
 * first-visit flag set (playwright.config.ts); the first-visit tests here clear it. Nothing
 * here calls a model.
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const FLAG = "bsproof.seen_intro";
const MIN_INTRO_MS = 2400;

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

const intro = (page: Page) => page.getByRole("status", { name: "Loading BSProof" });
const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const howTitle = (page: Page) => page.getByRole("heading", { name: "How a grade is made", level: 1 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.getByRole("navigation", { name: "Menu" }).getByRole("button", { name: "How it works" });

/** Records when the opening screen appeared and went, and the camera requests made meanwhile. */
async function watchIntro(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __gum: number; __marks: Record<string, number> };
    w.__gum = 0;
    w.__marks = {};
    const md = navigator.mediaDevices;
    if (md?.getUserMedia) {
      const original = md.getUserMedia.bind(md);
      md.getUserMedia = (c?: MediaStreamConstraints) => {
        w.__gum++;
        return original(c);
      };
    }
    new MutationObserver(() => {
      const shown = document.querySelector('[aria-label="Loading BSProof"]');
      if (shown && w.__marks.shown === undefined) {
        w.__marks.shown = performance.now();
        w.__marks.gumWhileShown = w.__gum;
      }
      if (shown) w.__marks.gumWhileShown = w.__gum;
      if (!shown && w.__marks.shown !== undefined && w.__marks.gone === undefined) {
        w.__marks.gone = performance.now();
      }
    }).observe(document, { subtree: true, childList: true });
  });
}

const marks = (page: Page) => page.evaluate(() => (window as unknown as { __marks: Record<string, number> }).__marks);

async function openHow(page: Page) {
  await page.getByRole("button", { name: "Open menu" }).click();
  await entry(page).click();
  await expect(howTitle(page)).toBeVisible();
}

async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: theme }).click();
  await page.keyboard.press("Escape");
}

test.describe("the app-opening screen (first visit)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("shows once, for at least 2.4 s, without asking for the camera; then Scan; a reload skips it", async ({ page }) => {
    await watchIntro(page);
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "BSProof", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(0);
    // Well into the screen: still showing, and no camera request yet.
    await page.waitForTimeout(1500);
    await expect(intro(page)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __gum: number }).__gum)).toBe(0);
    await expect(shutter(page)).toBeVisible({ timeout: 10_000 });
    await expect(intro(page)).toHaveCount(0);

    const m = await marks(page);
    expect(m.gone - m.shown).toBeGreaterThanOrEqual(MIN_INTRO_MS - 50);
    expect(m.gumWhileShown).toBe(0);
    // The camera is asked for once Scan appears (proves the counter works).
    expect(await page.evaluate(() => (window as unknown as { __gum: number }).__gum)).toBeGreaterThan(0);
    expect(await page.evaluate((k) => window.localStorage.getItem(k), FLAG)).toBe("1");

    await page.reload();
    await expect(shutter(page)).toBeVisible();
    expect((await marks(page)).shown).toBeUndefined();
  });

  test("with localStorage blocked it is remembered for the session", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    });
    await watchIntro(page);
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await expect(shutter(page)).toBeVisible({ timeout: 10_000 });
    expect(await page.evaluate((k) => window.sessionStorage.getItem(k), FLAG)).toBe("1");

    await page.reload();
    await expect(shutter(page)).toBeVisible();
    expect((await marks(page)).shown).toBeUndefined();
  });

  test("animates; with reduced motion nothing moves and everything shows at once", async ({ page }) => {
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    const animated = await intro(page).evaluate((el) => [...el.querySelectorAll("*")].map((x) => getComputedStyle(x).animationName));
    expect(animated.filter((n) => n !== "none").length).toBeGreaterThan(0);

    await page.evaluate((k) => window.localStorage.removeItem(k), FLAG);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(intro(page)).toBeVisible();
    const still = await intro(page).evaluate((el) => [...el.querySelectorAll("*")].map((x) => getComputedStyle(x).animationName));
    expect(still.every((name) => name === "none")).toBe(true);
    // Every letter and the logo are fully shown at once (the sweep line is motion only, so hidden).
    const letters = intro(page).locator("h1 span");
    await expect(letters).toHaveCount(7);
    for (const l of await letters.all()) expect(await l.evaluate((x) => getComputedStyle(x).opacity)).toBe("1");
    await expect(intro(page).getByRole("img", { name: "Lithuania BIO" })).toBeVisible();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`passes axe in ${theme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(intro(page)).toBeVisible();
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      await axe(page);
    });
  }
});

test.describe("How it works", () => {
  test("the menu entry opens it from Scan, closes the menu and is highlighted only there", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(entry(page)).not.toHaveAttribute("aria-current", /.*/);
    const plain = await entry(page).evaluate((el) => getComputedStyle(el).backgroundColor);
    await entry(page).click();
    await expect(howTitle(page)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu" })).toHaveCount(0);
    // Header: menu and profile only, no Scan/List switch.
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Account menu, signed out" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Screen" })).toHaveCount(0);

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(entry(page)).toHaveAttribute("aria-current", "page");
    expect(await entry(page).evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(plain);
    // Tapping it again keeps the screen and closes the menu.
    await entry(page).click();
    await expect(page.getByRole("navigation", { name: "Menu" })).toHaveCount(0);
    await expect(howTitle(page)).toBeVisible();

    await button(page, "Scan a supplement").click();
    await expect(shutter(page)).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(entry(page)).not.toHaveAttribute("aria-current", /.*/);
  });

  test("opens from List, keeping the List's choices", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await page.getByRole("button", { name: /^Supplement / }).click();
    await button(page, "Creatine").click();
    await openHow(page);
    await button(page, "Scan a supplement").click();
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await expect(page.getByRole("button", { name: /^Supplement / })).toContainText("Creatine");
  });

  test("opens from Grades and from an error screen, leaving the flow", async ({ page }) => {
    const ex = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", "photo-creatine-label.json"), "utf8"));
    let answer: { status: number; body: unknown } = { status: ex.http_status, body: ex.body };
    await page.route("**/api/scan/", (route) =>
      route.request().method() === "POST" ? route.fulfill({ status: answer.status, json: answer.body }) : route.fallback(),
    );
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    await shutter(page).click();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 15_000 });
    await openHow(page);
    // The flow's history entry is gone: Back cannot bring the old Grades back.
    await expect.poll(() => page.evaluate(() => (history.state as { mark?: string } | null)?.mark ?? null)).toBeNull();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toHaveCount(0);
    await expect(howTitle(page)).toBeVisible();

    answer = { status: 500, body: { status: "analyzer_failed" } };
    await button(page, "Scan a supplement").click();
    await expect(shutter(page)).toBeEnabled();
    await shutter(page).click();
    await expect(page.getByRole("heading", { name: "Something went wrong" })).toBeVisible({ timeout: 15_000 });
    await openHow(page);
    await expect(page.getByRole("heading", { name: "Something went wrong" })).toHaveCount(0);
  });

  test("panels: 'How the letter is made' and 'What grades can't tell you yet' start open; each toggles; a new visit resets them", async ({ page }) => {
    await page.goto("/");
    await openHow(page);
    const panels = [
      ["How the letter is made", true],
      ["What the letters mean", false],
      ["What you will see on a card", false],
      ["A worked example", false],
      ["What grades can't tell you yet", true],
      ["What keeps it honest", false],
    ] as const;
    const toggles = page.getByRole("main").getByRole("heading", { level: 2 }).getByRole("button");
    await expect(toggles).toHaveText(panels.map(([t]) => t));
    for (const [t, open] of panels) await expect(button(page, t)).toHaveAttribute("aria-expanded", String(open));
    for (const [t, open] of panels) {
      await button(page, t).click();
      await expect(button(page, t)).toHaveAttribute("aria-expanded", String(!open));
    }
    await expect(page.getByText("We are fairly sure vitamin D does not prevent fractures")).toBeVisible();
    await button(page, "Scan a supplement").click();
    await openHow(page);
    for (const [t, open] of panels) await expect(button(page, t)).toHaveAttribute("aria-expanded", String(open));
  });

  test("the grid on screen is the signed matrix (vocab/v3/rules.json)", async ({ page }) => {
    const matrix = JSON.parse(fs.readFileSync(path.join(process.cwd(), "vocab", "v3", "rules.json"), "utf8")).items.matrix.value as Record<
      string,
      Record<string, string>
    >;
    await page.goto("/");
    await openHow(page);
    const grid = page.locator("[data-grid]");
    await expect(grid).toHaveAttribute("role", "img");
    const shown = await grid.evaluate((g) => {
      const out: Record<string, Record<string, string>> = {};
      for (const row of g.querySelectorAll<HTMLElement>("[data-certainty]")) {
        out[row.dataset.certainty!] = {};
        for (const tile of row.querySelectorAll<HTMLElement>("[data-size]")) out[row.dataset.certainty!][tile.dataset.size!] = tile.textContent!.trim();
      }
      return out;
    });
    expect(shown).toEqual(matrix);
    // "?" tiles are dashed.
    const styles = await grid.locator("[data-size]").evaluateAll((ts) => ts.map((t) => [t.textContent, getComputedStyle(t).borderTopStyle]));
    for (const [letter, style] of styles) expect(style).toBe(letter === "?" ? "dashed" : "solid");
  });

  for (const theme of ["Light", "Dark"] as const) {
    test(`passes axe in ${theme.toLowerCase()} with every panel open`, async ({ page }) => {
      await page.goto("/");
      await setTheme(page, theme);
      await openHow(page);
      for (const t of ["What the letters mean", "What you will see on a card", "A worked example", "What keeps it honest"]) await button(page, t).click();
      await axe(page);
    });
  }

  for (const width of [360, 390, 430]) {
    test(`fits a ${width} px phone, and its button is reachable`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 360 ? 640 : 844 });
      await page.goto("/");
      await openHow(page);
      const main = page.getByRole("main");
      expect(await main.evaluate((m) => m.scrollWidth <= m.clientWidth)).toBe(true);
      await button(page, "Scan a supplement").scrollIntoViewIfNeeded();
      await expect(button(page, "Scan a supplement")).toBeInViewport();
      await button(page, "Scan a supplement").click();
      await expect(shutter(page)).toBeVisible();
    });
  }
});
