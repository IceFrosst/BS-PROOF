/*
 * UI checkpoint 1 (docs/ui/UPDATES-01.md): the Scan and List screens, the header and the
 * menu, both themes, phone sizes. The camera is Chromium's fake device (playwright.config.ts).
 * Opening and using either screen sends nothing to POST /api/scan until the shutter or search
 * starts the Grading flow (checkpoint 2, tests/e2e/checkpoint2.spec.ts).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/* axe is CPU-heavy; a timeout here reads as an accessibility failure, which is
 * the wrong alarm, so give the scans room (measured 2026-08-24). */
test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

function recordScanRequests(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (r) => {
    // Scans only: GET /api/scan (does a photo need sign-in? checkpoint 6) is asked once on load.
    if (r.url().includes("/api/scan") && r.method() === "POST") calls.push(r.url());
  });
  return calls;
}

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

const hint = (page: Page) => page.locator("main:visible [aria-live=polite]");
const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const search = (page: Page) => page.getByRole("button", { name: "Search grades" });
const supplementField = (page: Page) => page.getByRole("button", { name: /^Supplement / });
const formField = (page: Page) => page.getByRole("button", { name: /^Form / });
const scanTab = (page: Page) => page.getByRole("button", { name: "Scan", exact: true });

async function toList(page: Page) {
  await page.getByRole("button", { name: "Graded supplements list" }).click();
}

test.describe("Scan", () => {
  test("opens on Scan with the live camera, sending nothing", async ({ page }) => {
    const calls = recordScanRequests(page);
    await page.goto("/");
    await expect(scanTab(page)).toHaveAttribute("aria-pressed", "true");
    await expect(hint(page)).toHaveText("Fit the back label in the frame");
    await expect(shutter(page)).toBeEnabled();
    expect(calls).toEqual([]);
  });

  test("camera refused: the message replaces the preview; the shutter is disabled, the gallery is not", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Camera access is needed" })).toBeVisible();
    await expect(shutter(page)).toBeDisabled();
    await expect(page.getByRole("button", { name: "Choose a photo from your gallery" })).toBeEnabled();
    await expect(page.getByTestId("scan-frame")).toHaveCount(0);
  });

  test("the camera stops on List and restarts on Scan", async ({ page }) => {
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    await toList(page);
    await expect(page.locator("video")).toHaveCount(0);
    await scanTab(page).click();
    await expect(shutter(page)).toBeEnabled();
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    await axe(page);
  });
});

test.describe("List", () => {
  test("offers only the graded forms, with catalog labels", async ({ page }) => {
    await page.goto("/");
    await toList(page);
    await expect(hint(page)).toHaveText("Choose a supplement");
    await supplementField(page).click();
    const supplements = page.getByRole("group", { name: "Supplement options" }).getByRole("button");
    await expect(supplements).toHaveText(["Creatine", "Omega-3", "Vitamin C", "Vitamin D"]);
    await supplements.first().click();
    await formField(page).click();
    await expect(page.getByRole("group", { name: "Form options" }).getByRole("button")).toHaveText([
      "Creatine monohydrate",
      "Creatine anhydrous",
      "Creatine citrate",
      "Creatine malate",
      "Creatine nitrate",
    ]);
  });

  test("walks the hints; never preselects a form; a new supplement clears it", async ({ page }) => {
    const calls = recordScanRequests(page);
    await page.route("**/api/graded/", (route) =>
      route.fulfill({
        json: {
          grading_status: "v3_draft",
          ingredients: [
            { id: "creatine", label: "Creatine", forms: [{ id: "creatine_monohydrate", label: "Creatine monohydrate" }] },
            { id: "vitamin_d", label: "Vitamin D", forms: [{ id: "vitamin_d3_cholecalciferol", label: "Vitamin D3 (cholecalciferol)" }] },
          ],
        },
      }),
    );
    await page.goto("/");
    await toList(page);
    await expect(formField(page)).toBeDisabled();
    await expect(search(page)).toBeDisabled();

    await supplementField(page).click();
    await page.getByRole("button", { name: "Creatine", exact: true }).click();
    await expect(hint(page)).toHaveText("Now choose its form");
    // One form only, still not preselected.
    await expect(formField(page)).toHaveText("Select form");
    await expect(search(page)).toBeDisabled();

    await formField(page).click();
    await page.getByRole("button", { name: "Creatine monohydrate" }).click();
    await expect(hint(page)).toHaveText("Ready to search");
    await expect(search(page)).toBeEnabled();

    // Choices survive a trip to Scan and back.
    await scanTab(page).click();
    await toList(page);
    await expect(formField(page)).toHaveText("Creatine monohydrate");

    await supplementField(page).click();
    await page.getByRole("button", { name: "Vitamin D", exact: true }).click();
    await expect(formField(page)).toHaveText("Select form");
    await expect(hint(page)).toHaveText("Now choose its form");
    await expect(search(page)).toBeDisabled();
    expect(calls).toEqual([]);
  });

  test("loading, failed with retry, and empty", async ({ page }) => {
    let mode: "fail" | "empty" = "fail";
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route("**/api/graded/", async (route) => {
      await gate;
      if (mode === "fail") return route.fulfill({ status: 500, body: "" });
      return route.fulfill({ json: { grading_status: "v3_draft", ingredients: [] } });
    });
    await page.goto("/");
    await toList(page);
    // Loading: skeletons and the hint, no fields yet, search disabled.
    await expect(hint(page)).toHaveText("Loading supplements…");
    await expect(page.locator("[aria-busy=true]")).toBeVisible();
    await expect(search(page)).toBeDisabled();
    release();
    // Failed: the message, no hint; Try again loads again.
    await expect(page.getByRole("heading", { name: "Couldn't load the list" })).toBeVisible();
    await expect(hint(page)).toHaveCount(0);
    await expect(search(page)).toBeDisabled();
    mode = "empty";
    await page.getByRole("button", { name: "Try again" }).click();
    // Empty: the message; Scan a label goes to Scan.
    await expect(page.getByRole("heading", { name: "No graded supplements yet" })).toBeVisible();
    await expect(hint(page)).toHaveCount(0);
    await expect(search(page)).toBeDisabled();
    await page.getByRole("button", { name: "Scan a label" }).click();
    await expect(scanTab(page)).toHaveAttribute("aria-pressed", "true");
    await expect(shutter(page)).toBeEnabled();
  });

  test("has no detectable accessibility violations, open panel included", async ({ page }) => {
    await page.goto("/");
    await toList(page);
    await supplementField(page).click();
    await axe(page);
  });
});

test.describe("Menu and theme", () => {
  test("opens, switches theme, and closes with X, Escape and a tap outside", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "light");
    const menu = page.getByRole("navigation", { name: "Menu" });

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("img", { name: "Lithuania BIO" })).toBeVisible();
    await menu.getByRole("button", { name: "Dark" }).click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await axe(page);
    await menu.getByRole("button", { name: "Close menu" }).click();
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);

    await page.getByRole("button", { name: "Open menu" }).click();
    const viewport = page.viewportSize()!;
    await page.mouse.click(viewport.width - 10, viewport.height / 2);
    await expect(menu).toHaveCount(0);
    // Dark holds for the visit; a reload is light again (no saved preference yet).
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");
  });

  test("dark List has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("button", { name: "Dark" }).click();
    await page.keyboard.press("Escape");
    await toList(page);
    await expect(hint(page)).toHaveText("Choose a supplement");
    await axe(page);
  });
});

/* Phone first (UPDATES-01 §3): at each size nothing overlaps and nothing scrolls sideways. */
for (const size of [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`layout holds at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    const header = (await page.locator("header").boundingBox())!;
    const frame = (await page.getByTestId("scan-frame").boundingBox())!;
    const pill = (await hint(page).boundingBox())!;
    const button = (await shutter(page).boundingBox())!;
    expect(frame.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(frame.y + frame.height).toBeLessThanOrEqual(pill.y);
    expect(pill.y + pill.height).toBeLessThanOrEqual(button.y);
    expect(button.y + button.height).toBeLessThanOrEqual(size.height);
    expect(frame.height).toBeGreaterThan(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);

    await toList(page);
    await supplementField(page).click();
    const fields = (await supplementField(page).boundingBox())!;
    const listPill = (await hint(page).boundingBox())!;
    expect(fields.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(fields.y + fields.height).toBeLessThanOrEqual(listPill.y);
  });
}
