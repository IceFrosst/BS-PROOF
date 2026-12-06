/*
 * UI checkpoint 5 (docs/ui/UPDATES-05.md): the waiting list. Availability hides every Waiting
 * List button and the form; each join answer -> its state; sending disables and never
 * double-submits; the address survives "failed" and "offline"; the source tag; the pop-up's
 * focus, Escape and dim layer; on PC the page is the first screen, the buttons switch to it,
 * and the other screens sit in the 390 px column. The test server has no Supabase, so its own
 * answer is "unavailable"; other answers are served by page.route (the committed real
 * examples where one exists). Nothing here writes to a database or calls a model.
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

function example(name: string): { status: number; body: unknown } {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { status: e.http_status, body: e.body };
}

type Answer = { status: number; body: unknown } | "abort";
const JOINED: Answer = { status: 200, body: { status: "joined" } };

/**
 * Serve GET /api/waitlist/ (true, false, an error status, or no answer) and answer each POST
 * with the next answer (the last repeats), after `delayMs`. Returns the bodies sent.
 */
async function waitlist(page: Page, get: boolean | number | "abort", joins: Answer[] = [JOINED], delayMs = 0) {
  const sent: Array<Record<string, unknown>> = [];
  await page.route("**/api/waitlist/", async (route: Route) => {
    if (route.request().method() === "GET") {
      if (get === "abort") return route.abort("internetdisconnected");
      if (typeof get === "number") return route.fulfill({ status: get, body: "Internal error" });
      return route.fulfill({ status: 200, json: { waitlist_available: get } });
    }
    sent.push(route.request().postDataJSON());
    const answer = joins[Math.min(sent.length - 1, joins.length - 1)];
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (answer === "abort") return route.abort("internetdisconnected");
    return route.fulfill({ status: answer.status, json: answer.body });
  });
  return sent;
}

/** A typed scan answered with the committed real creatine answer: the Grades screen. */
async function toGrades(page: Page) {
  await page.route("**/api/scan/", (route) =>
    route.request().method() === "POST" ? route.fulfill({ status: 200, json: example("manual-creatine-monohydrate").body }) : route.fallback(),
  );
  await page.getByRole("button", { name: "Graded supplements list" }).click();
  await page.getByRole("button", { name: /^Supplement / }).click();
  await button(page, "Creatine").click();
  await page.getByRole("button", { name: /^Form / }).click();
  await button(page, "Creatine monohydrate").click();
  await page.getByRole("button", { name: "Search grades" }).click();
  await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 10_000 });
}

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const pill = (page: Page) => button(page, "Waiting List");
const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const dialog = (page: Page) => page.getByRole("dialog");
const field = (page: Page) => page.getByLabel("Email address");
const join = (page: Page) => page.getByRole("button", { name: /^(Join the waiting list|Joining…)$/ });
// Scoped: Next.js has its own (empty) role="alert" route announcer.
const alertBox = (page: Page) => dialog(page).getByRole("alert");
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });

async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: theme }).click();
  await page.keyboard.press("Escape");
}

async function openPopUp(page: Page) {
  await expect(pill(page)).toBeVisible();
  await pill(page).click();
  await expect(dialog(page)).toBeVisible();
}

async function submit(page: Page, email: string) {
  await field(page).fill(email);
  await join(page).click();
}

test.describe("phone", () => {
  test("unavailable (the server's own answer): no Waiting List button on Scan, List or Grades", async ({ page }) => {
    const get = page.waitForResponse((r) => r.url().endsWith("/api/waitlist/") && r.request().method() === "GET");
    await page.goto("/");
    expect(await (await get).json()).toEqual({ waitlist_available: false });
    await expect(shutter(page)).toBeVisible();
    await expect(pill(page)).toHaveCount(0);
    await toGrades(page);
    await expect(button(page, "Scan another supplement")).toBeVisible();
    await expect(pill(page)).toHaveCount(0);
  });

  for (const [name, get] of [["an error status", 500], ["no answer while online", "abort"]] as const) {
    test(`availability check fails with ${name}: hidden`, async ({ page }) => {
      await waitlist(page, get);
      await page.goto("/");
      await expect(shutter(page)).toBeVisible();
      await page.waitForTimeout(500);
      await expect(pill(page)).toHaveCount(0);
    });
  }

  test("availability check fails while offline: shown, and joining says No connection", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "onLine", { get: () => false }));
    await waitlist(page, "abort", ["abort"]);
    await page.goto("/");
    await openPopUp(page);
    await submit(page, "a@example.com");
    await expect(alertBox(page)).toHaveText("No connection. Check your internet and try again.");
  });

  test("available: the pill on Scan and List (84 px from the top), not on How it works; List selectors below it; Grades has the second button", async ({ page }) => {
    await waitlist(page, true);
    await page.goto("/");
    await expect(pill(page)).toBeVisible();
    expect(Math.round((await pill(page).boundingBox())!.y)).toBe(84);
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await expect(pill(page)).toBeVisible();
    const pillBottom = (await pill(page).boundingBox())!.y + 44;
    const selector = (await page.getByRole("button", { name: /^Supplement / }).boundingBox())!;
    expect(selector.y).toBeGreaterThan(pillBottom);
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Menu" }).getByRole("button", { name: "How it works" }).click();
    await expect(page.getByRole("heading", { name: "How a grade is made", level: 1 })).toBeVisible();
    await expect(pill(page)).toHaveCount(0);
    await button(page, "Scan a supplement").click();
    await toGrades(page);
    await button(page, "Waiting List").click();
    await expect(dialog(page)).toBeVisible();
    await expect(heading(page, "Join the waiting list")).toBeFocused();
  });

  test("the pop-up: title focused, Tab stays inside, Escape returns focus to the pill; dim layer and X close; reopening is empty", async ({ page, viewport }) => {
    await waitlist(page, true);
    await page.goto("/");
    await openPopUp(page);
    await expect(dialog(page)).toHaveAttribute("aria-modal", "true");
    await expect(dialog(page)).toHaveAccessibleName("Join the waiting list");
    await expect(heading(page, "Join the waiting list")).toBeFocused();
    const inside = () => page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      expect(await inside()).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await inside()).toBe(true);
    }
    await field(page).fill("typed@example.com");
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(pill(page)).toBeFocused();

    await openPopUp(page);
    await expect(field(page)).toHaveValue("");
    await page.mouse.click(8, viewport!.height - 8); // the dim layer
    await expect(dialog(page)).toHaveCount(0);

    await openPopUp(page);
    await button(page, "Close").click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(pill(page)).toBeFocused();
  });

  test("Enter submits; joined: title, check, no inbox promise; Done closes", async ({ page }) => {
    const sent = await waitlist(page, true, [JOINED]);
    await page.goto("/");
    await openPopUp(page);
    await field(page).fill("me@example.com");
    await field(page).press("Enter");
    await expect(heading(page, "You're on the list")).toBeVisible();
    await expect(dialog(page)).toContainText("We don't send a confirmation email, so there is nothing to look for in your inbox.");
    expect(sent).toEqual([{ email: "me@example.com" }]);
    await button(page, "Done").click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test("already joined is a success: no alert, no warning", async ({ page }) => {
    await waitlist(page, true, [{ status: 200, body: { status: "already_joined" } }]);
    await page.goto("/");
    await openPopUp(page);
    await submit(page, "me@example.com");
    await expect(heading(page, "You're already on the list")).toBeVisible();
    await expect(dialog(page)).toContainText("This address is already on the list. You don't need to do anything else.");
    await expect(alertBox(page)).toHaveCount(0);
  });

  test("invalid: the API's own message (the real answer, and any other), the field marked; typing clears it", async ({ page }) => {
    await waitlist(page, true, [example("waitlist-invalid-email"), { status: 400, body: { status: "invalid_email", error: "A message only the API knows." } }]);
    await page.goto("/");
    await openPopUp(page);
    await submit(page, "no-at-sign");
    await expect(alertBox(page)).toHaveText("That address is missing an @.");
    await expect(field(page)).toHaveAttribute("aria-invalid", "true");
    await expect(field(page)).toHaveValue("no-at-sign");
    await field(page).press("End");
    await field(page).type("x");
    await expect(alertBox(page)).toHaveCount(0);
    await expect(field(page)).not.toHaveAttribute("aria-invalid", "true");
    await join(page).click();
    await expect(alertBox(page)).toHaveText("A message only the API knows.");
  });

  for (const [name, answer, text] of [
    ["failed (502, its detail never shown)", { status: 502, body: { status: "failed", error: "insert failed: 500 secret-detail" } }, "We couldn't save your address. Please try again in a moment."],
    ["an unexpected answer", { status: 500, body: "oops" }, "We couldn't save your address. Please try again in a moment."],
    ["no connection", "abort", "No connection. Check your internet and try again."],
  ] as const) {
    test(`${name}: the alert, the address kept`, async ({ page }) => {
      await waitlist(page, true, [answer]);
      await page.goto("/");
      await openPopUp(page);
      await submit(page, "keep@example.com");
      await expect(alertBox(page)).toHaveText(text);
      await expect(dialog(page)).not.toContainText("secret-detail");
      await expect(field(page)).toHaveValue("keep@example.com");
      await expect(field(page)).toBeEnabled();
    });
  }

  test("unavailable while open: closed state, Done, then no Waiting List button anywhere", async ({ page }) => {
    await waitlist(page, true, [example("waitlist-unavailable")]);
    await page.goto("/");
    await openPopUp(page);
    await submit(page, "me@example.com");
    await expect(heading(page, "The waiting list is closed")).toBeVisible();
    await expect(dialog(page)).toContainText("We aren't taking sign-ups right now. Please check back later.");
    await expect(field(page)).toHaveCount(0);
    await button(page, "Done").click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test("sending: field and button disabled, Joining…, and one request however often it is submitted", async ({ page }) => {
    const sent = await waitlist(page, true, [JOINED], 1500);
    await page.goto("/");
    await openPopUp(page);
    await field(page).fill("once@example.com");
    // Two submits in the same task, before the disabled state can render.
    await page.evaluate(() => {
      const form = document.querySelector<HTMLFormElement>('[role="dialog"] form')!;
      form.requestSubmit();
      form.requestSubmit();
    });
    await expect(join(page)).toHaveText("Joining…");
    await expect(join(page)).toBeDisabled();
    await expect(field(page)).toBeDisabled();
    await join(page).click({ force: true });
    await expect(heading(page, "You're on the list")).toBeVisible();
    expect(sent).toHaveLength(1);
  });

  for (const [query, expected] of [
    ["?source=qr", "qr"],
    ["?source=stand", "stand"],
    ["?source=%20Web", "web"],
    ["?source=twitter", undefined],
    ["", undefined],
  ] as const) {
    test(`source tag "${query}" -> ${expected ?? "nothing"}, surviving Scan -> List -> Scan`, async ({ page }) => {
      const sent = await waitlist(page, true);
      await page.goto(`/${query}`);
      await page.getByRole("button", { name: "Graded supplements list" }).click();
      await page.getByRole("button", { name: "Scan", exact: true }).click();
      await openPopUp(page);
      await submit(page, "tag@example.com");
      await expect(heading(page, "You're on the list")).toBeVisible();
      expect(sent).toEqual([expected ? { email: "tag@example.com", source: expected } : { email: "tag@example.com" }]);
    });
  }

  for (const theme of ["Light", "Dark"] as const) {
    test(`axe: the pop-up's form and its invalid state in ${theme.toLowerCase()}`, async ({ page }) => {
      await waitlist(page, true, [example("waitlist-invalid-email")]);
      await page.goto("/");
      await setTheme(page, theme);
      await openPopUp(page);
      await axe(page);
      await submit(page, "x");
      await expect(alertBox(page)).toBeVisible();
      await axe(page);
    });
  }
});

test.describe("PC", () => {
  test.skip(({ isMobile }) => isMobile, "the PC layout is for desktop browsers");
  test.use({ viewport: { width: 1280, height: 800 } });

  const page1 = (page: Page) => heading(page, "Supplement grades, built from the research.");
  const card = (page: Page) => page.getByRole("region", { name: "Waiting list" });
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });

  test.describe("first visit", () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test("the waiting list page first, without the opening screen (and the flag left unset)", async ({ page }) => {
      await page.goto("/");
      await expect(page1(page)).toBeVisible({ timeout: 1500 });
      await expect(page.getByRole("status", { name: "Loading BSProof" })).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem("bsproof.seen_intro"))).toBeNull();
    });
  });

  test("unavailable (the server's own answer): the card is closed, and Scan a supplement opens Scan in the 390 px column", async ({ page }) => {
    await page.goto("/");
    await expect(page1(page)).toBeVisible();
    await expect(card(page).getByRole("heading", { name: "The waiting list is closed" })).toBeVisible();
    await expect(card(page).getByLabel("Email address")).toHaveCount(0);
    await card(page).getByRole("button", { name: "Scan a supplement" }).click();
    await expect(shutter(page)).toBeVisible();
    await expect(pill(page)).toHaveCount(0);
    const menu = (await page.getByRole("button", { name: "Open menu" }).boundingBox())!;
    const profile = (await page.getByRole("button", { name: "Account menu, signed out" }).boundingBox())!;
    expect(menu.x).toBeGreaterThanOrEqual(445);
    expect(profile.x + profile.width).toBeLessThanOrEqual(835);
  });

  test("available: the pill in the column switches to the page (no pop-up); joining there ends on Scan a supplement", async ({ page }) => {
    const sent = await waitlist(page, true, [JOINED]);
    await page.goto("/?source=web");
    await nav(page).getByRole("button", { name: "Scan a supplement" }).click();
    await expect(shutter(page)).toBeVisible();
    await pill(page).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page1(page)).toBeVisible();
    await card(page).getByLabel("Email address").fill("pc@example.com");
    await card(page).getByRole("button", { name: "Join the waiting list" }).click();
    await expect(card(page).getByRole("heading", { name: "You're on the list" })).toBeVisible();
    expect(sent).toEqual([{ email: "pc@example.com", source: "web" }]);
    await card(page).getByRole("button", { name: "Scan a supplement" }).click();
    await expect(shutter(page)).toBeVisible();
  });

  test("invalid and failed show inside the card", async ({ page }) => {
    await waitlist(page, true, [example("waitlist-invalid-email"), { status: 502, body: { status: "failed" } }]);
    await page.goto("/");
    await card(page).getByLabel("Email address").fill("nope");
    await card(page).getByRole("button", { name: "Join the waiting list" }).click();
    await expect(card(page).getByRole("alert")).toHaveText("That address is missing an @.");
    await card(page).getByRole("button", { name: "Join the waiting list" }).click();
    await expect(card(page).getByRole("alert")).toHaveText("We couldn't save your address. Please try again in a moment.");
    await expect(card(page).getByLabel("Email address")).toHaveValue("nope");
  });

  test("Grades' Waiting List button switches to the page", async ({ page }) => {
    await waitlist(page, true);
    await page.goto("/");
    await nav(page).getByRole("button", { name: "Scan a supplement" }).click();
    await toGrades(page);
    await button(page, "Waiting List").click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page1(page)).toBeVisible();
  });

  test("the theme toggle, How it works in the column, and narrowing the window goes to Scan", async ({ page }) => {
    await page.goto("/");
    await nav(page).getByRole("button", { name: "Dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(nav(page).getByRole("button", { name: "Light theme" })).toBeVisible();
    await nav(page).getByRole("button", { name: "How it works" }).click();
    await expect(page.getByRole("heading", { name: "How a grade is made", level: 1 })).toBeVisible();
    expect((await page.getByRole("button", { name: "Open menu" }).boundingBox())!.x).toBeGreaterThanOrEqual(445);
    await page.goto("/");
    await expect(page1(page)).toBeVisible();
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(shutter(page)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(shutter(page)).toBeVisible();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe: the page in ${theme}, form and closed`, async ({ page }) => {
      await waitlist(page, true);
      await page.goto("/");
      if (theme === "dark") await nav(page).getByRole("button", { name: "Dark theme" }).click();
      await expect(card(page).getByLabel("Email address")).toBeVisible();
      await axe(page);
      await page.unrouteAll();
      await page.goto("/");
      if (theme === "dark") await nav(page).getByRole("button", { name: "Dark theme" }).click();
      await expect(card(page).getByRole("heading", { name: "The waiting list is closed" })).toBeVisible();
      await axe(page);
    });
  }
});
