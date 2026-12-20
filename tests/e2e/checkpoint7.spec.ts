/*
 * UI checkpoint 7 (docs/ui/UPDATES-07.md, founder-approved plan 2026-12-06): the language switch.
 * Lithuanian and Catalan are translated (2026-12-20), so elements are found by their name in any
 * of the three languages (anyLang) and a change of language is checked by its visible text too;
 * the long-text rule is checked with the real text plus test-side pseudo-text at 320 px and
 * doubled font sizes.
 */
import { expect, test, type Page } from "@playwright/test";

import { ITEMS, STORAGE_KEY, anyLang, anyLangStart, anyLangText, axe, drawer, google, historyRegion, openHistory, profileIn, searchCreatine, setTheme, setup, sheet, shutter } from "./fakes";

test.describe.configure({ timeout: 120_000 });

const LANG_KEY = "bsproof.lang";
const menuButton = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.header.openMenu) });
const menu = (page: Page) => page.getByRole("navigation", { name: anyLang((s) => s.menu.label) });
const switchIn = (scope: ReturnType<Page["getByRole"]> | Page) => scope.getByRole("group", { name: anyLang((s) => s.menu.language) });
const ingredientsHeading = (page: Page) => page.getByRole("heading", { name: anyLang((s) => s.grades.ingredients), level: 1 });
const listButton = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.header.list) });
const button = (scope: ReturnType<Page["getByRole"]> | Page, name: "English" | "Lietuvių" | "Català") => switchIn(scope).getByRole("button", { name });
const htmlLang = (page: Page) => page.evaluate(() => document.documentElement.lang);

async function expectSwitch(scope: ReturnType<Page["getByRole"]> | Page, chosen: "en" | "lt" | "ca") {
  const buttons = switchIn(scope).getByRole("button");
  await expect(buttons).toHaveText(["EN", "LT", "CA"]);
  for (const [i, [lang, name]] of ([["en", "English"], ["lt", "Lietuvių"], ["ca", "Català"]] as const).entries()) {
    const b = buttons.nth(i);
    await expect(b).toHaveAttribute("lang", lang);
    await expect(b).toHaveAttribute("aria-label", name);
    await expect(b).toHaveAttribute("aria-pressed", String(lang === chosen));
  }
}

/** A marker that only survives if the page is never reloaded. */
async function mark(page: Page) {
  await page.evaluate(() => ((window as unknown as { __kept: number }).__kept = 7));
}
async function stillMarked(page: Page) {
  expect(await page.evaluate(() => (window as unknown as { __kept?: number }).__kept)).toBe(7);
}

test.describe("the switch in the menu", () => {
  test("EN, LT, CA with their own lang and name, above Light/Dark; a press keeps the menu open, sets <html lang>, no reload", async ({ page }) => {
    await setup(page, { gate: false });
    await page.goto("/");
    await menuButton(page).click();
    await expectSwitch(menu(page), "en");
    expect(await htmlLang(page)).toBe("en");

    const lang = (await switchIn(menu(page)).boundingBox())!;
    const theme = (await menu(page).getByRole("group", { name: "Appearance" }).boundingBox())!;
    expect(lang.y + lang.height).toBeLessThan(theme.y);
    expect(Math.round(theme.y - (lang.y + lang.height))).toBe(24);

    await mark(page);
    await button(menu(page), "Lietuvių").click();
    await expect(menu(page)).toBeVisible();
    await expectSwitch(menu(page), "lt");
    await expect.poll(() => htmlLang(page)).toBe("lt");
    await expect(menu(page).getByRole("button", { name: "Kaip tai veikia" })).toBeVisible();
    await button(menu(page), "Català").click();
    await expect.poll(() => htmlLang(page)).toBe("ca");
    await expect(menu(page).getByRole("button", { name: "Com funciona" })).toBeVisible();
    await expect.poll(() => page.title()).toBe("BSProof · Notes de suplements basades en la recerca");
    await stillMarked(page);
  });

  test("remembered on this device after a reload; never sent anywhere", async ({ page }) => {
    const urls: string[] = [];
    page.on("request", (r) => urls.push(`${r.method()} ${r.url()} ${r.postData() ?? ""} ${JSON.stringify(r.headers())}`));
    await setup(page, { gate: false });
    await page.goto("/");
    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG_KEY)).toBe("lt");
    expect((await page.context().cookies()).map((c) => c.name)).not.toContain(LANG_KEY);
    await page.reload();
    await expect.poll(() => htmlLang(page)).toBe("lt");
    await menuButton(page).click();
    await expectSwitch(menu(page), "lt");
    // Searching the List afterwards: the choice is in no request (address, body or header).
    await page.keyboard.press("Escape");
    await listButton(page).click();
    await searchCreatine(page);
    await expect(ingredientsHeading(page)).toBeVisible({ timeout: 15_000 });
    for (const u of urls.filter((u) => u.includes("/api/"))) {
      expect(u).not.toMatch(/lang[=":]/i);
      expect(u).not.toContain(LANG_KEY);
    }
  });

  test("the List's choices and a Grades answer stay when the language changes", async ({ page }) => {
    await setup(page, { gate: false });
    await page.goto("/");
    await listButton(page).click();
    await page.getByRole("button", { name: anyLangStart((s) => s.list.supplement) }).click();
    await page.getByRole("button", { name: "Creatine", exact: true }).click();
    await menuButton(page).click();
    await button(menu(page), "Català").click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: anyLangStart((s) => s.list.supplement) })).toContainText("Creatine");

    await page.getByRole("button", { name: anyLangStart((s) => s.list.form) }).click();
    await page.getByRole("button", { name: "Creatine monohydrate", exact: true }).click();
    await page.getByRole("button", { name: anyLang((s) => s.list.search) }).click();
    await expect(ingredientsHeading(page)).toBeVisible({ timeout: 15_000 });
    await mark(page);
    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    await page.keyboard.press("Escape");
    await expect(ingredientsHeading(page)).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /Creatine/ }).first()).toBeVisible();
    await stillMarked(page);
  });

  test("API text is marked English inside a translated screen", async ({ page }) => {
    await setup(page, { gate: false });
    await page.goto("/?lang=lt");
    await listButton(page).click();
    await searchCreatine(page);
    await expect(ingredientsHeading(page)).toBeVisible({ timeout: 15_000 });
    expect(await page.locator('[role="note"] [lang="en"]').count()).toBeGreaterThan(0);
    expect(await page.locator('article h3[lang="en"]').count()).toBeGreaterThan(0);
  });
});

test.describe("first visit", () => {
  for (const [locale, expected] of [
    ["lt-LT", "lt"],
    ["ca-ES", "ca"],
    ["en-US", "en"],
    ["es-ES", "en"],
  ] as const) {
    test.describe(`browser ${locale}`, () => {
      test.use({ locale });
      test(`-> ${expected}, not stored`, async ({ page }) => {
        await setup(page, { gate: false });
        await page.goto("/");
        await expect.poll(() => htmlLang(page)).toBe(expected);
        await menuButton(page).click();
        await expectSwitch(menu(page), expected);
        expect(await page.evaluate((k) => localStorage.getItem(k), LANG_KEY)).toBeNull();
      });
    });
  }

  test.describe("a Catalan speaker whose browser lists Spanish first", () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => Object.defineProperty(navigator, "languages", { get: () => ["es-ES", "es", "ca", "en"] }));
    });
    test("-> ca", async ({ page }) => {
      await setup(page, { gate: false });
      await page.goto("/");
      await expect.poll(() => htmlLang(page)).toBe("ca");
    });
  });

  test.describe("?lang=", () => {
    test.use({ locale: "lt-LT" });
    test("overrides the browser on a first visit and is remembered like a choice", async ({ page }) => {
      await setup(page, { gate: false });
      await page.goto("/?lang=ca");
      await expect.poll(() => htmlLang(page)).toBe("ca");
      expect(await page.evaluate((k) => localStorage.getItem(k), LANG_KEY)).toBe("ca");
      expect(page.url()).toContain("lang=ca"); // the address is left alone
      await page.goto("/");
      await expect.poll(() => htmlLang(page)).toBe("ca");
    });
    test("never overrides a stored choice", async ({ page }) => {
      await setup(page, { gate: false });
      await page.goto("/");
      await menuButton(page).click();
      await button(menu(page), "English").click();
      await page.goto("/?lang=ca");
      await expect.poll(() => htmlLang(page)).toBe("en");
    });
  });
});

test.describe("signed in", () => {
  test("History dates follow the language, in place; signing out keeps the language", async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    await openHistory(page);
    const first = historyRegion(page).getByRole("button").filter({ hasText: anyLangText((s) => s.history.photoScan) });
    await expect(first).toContainText("6 Dec 2026, 11:42");
    await page.keyboard.press("Escape");

    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    await page.keyboard.press("Escape");
    await openHistory(page);
    await expect(first).toContainText("2026-12-06 11:42");
    await page.keyboard.press("Escape");

    await menuButton(page).click();
    await button(menu(page), "Català").click();
    await page.keyboard.press("Escape");
    await openHistory(page);
    await expect(first).toContainText("11:42");
    await expect(first).not.toContainText("6 Dec 2026");
    await historyRegion(page).getByRole("button", { name: anyLang((s) => s.account.back) }).click();

    await drawer(page).getByRole("button", { name: anyLang((s) => s.account.logOut) }).click();
    await expect(drawer(page)).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBeNull();
    await expect.poll(() => htmlLang(page)).toBe("ca");
  });

  test("Google's button gets the chosen language", async ({ page }) => {
    await setup(page, { gis: "hang" });
    await page.goto("/");
    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    await page.keyboard.press("Escape");
    await shutter(page).click();
    await expect(google(page)).toHaveAttribute("data-locale", "lt");
    await page.keyboard.press("Escape");
    await menuButton(page).click();
    await button(menu(page), "Català").click();
    await page.keyboard.press("Escape");
    await shutter(page).click();
    await expect(sheet(page)).toBeVisible();
    await expect(google(page)).toHaveAttribute("data-locale", "ca");
  });

  test("the profile tile and session are untouched by a language change", async ({ page }) => {
    await setup(page, { signedIn: true });
    await page.goto("/");
    await expect(profileIn(page)).toHaveText("J");
    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    await page.keyboard.press("Escape");
    await expect(profileIn(page)).toHaveText("J");
    expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).not.toBeNull();
  });
});

test.describe("PC: the waiting list header", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("left of the theme toggle, 12 px apart; a typed email stays when the language changes", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "PC only");
    await setup(page, { gate: false });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: anyLang((s) => s.waitlistPage.nav) });
    await expectSwitch(nav, "en");
    const lang = (await switchIn(nav).boundingBox())!;
    const theme = (await nav.getByRole("button", { name: "Dark theme" }).boundingBox())!;
    expect(Math.round(theme.x - (lang.x + lang.width))).toBe(12);

    await page.getByRole("textbox", { name: anyLang((s) => s.waitlist.emailLabel) }).fill("ana@example.com");
    await mark(page);
    await button(nav, "Català").click();
    await expectSwitch(nav, "ca");
    await expect.poll(() => htmlLang(page)).toBe("ca");
    await expect(page.getByRole("textbox", { name: anyLang((s) => s.waitlist.emailLabel) })).toHaveValue("ana@example.com");
    await stillMarked(page);
  });
});

for (const theme of ["Light", "Dark"] as const) {
  test(`axe: the menu with Lithuanian chosen, ${theme.toLowerCase()}`, async ({ page }) => {
    await setup(page, { gate: false });
    await page.goto("/");
    if (theme === "Dark") await setTheme(page, "Dark");
    await menuButton(page).click();
    await button(menu(page), "Lietuvių").click();
    await axe(page);
  });

  test(`axe: the PC header with Catalan chosen, ${theme.toLowerCase()}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "PC only");
    await page.setViewportSize({ width: 1280, height: 800 });
    await setup(page, { gate: false });
    await page.goto("/");
    if (theme === "Dark") await page.getByRole("button", { name: "Dark theme" }).click();
    await button(page.getByRole("navigation", { name: anyLang((s) => s.waitlistPage.nav) }), "Català").click();
    await axe(page);
  });
}

/* --------------------------------------------- long text at 320 px and 200% text size */

/**
 * Test-side only (the app has no switch for it): every visible text 40% longer, and every font
 * size scaled as Android scales text at 200% (its non-linear table, Android 14+: small text
 * doubles, large text grows less: 14 -> 26, 30 -> 38, 100 -> 100). The app's sizes are all px, so
 * a desktop browser's text-size setting has no effect; Android's applies. Then: nothing scrolls
 * sideways, no text is cut by a box that hides overflow or spills out of its box, and no two
 * controls of a group overlap.
 */
async function stress(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode as Text);
    for (const t of texts) {
      const s = t.data.trim();
      // Words of 8 letters, as long Lithuanian and Catalan words are ("papildų", "suplements").
      if (s.length > 1) t.data = t.data + " " + "ĀČĘĖĮŠŲŽ ".repeat(Math.ceil((s.length * 0.4) / 9)).slice(0, Math.ceil(s.length * 0.4)).trim();
    }
    // Android's FontScaleConverter table for 2.0 (px taken as sp), linear between points.
    const FROM = [8, 10, 12, 14, 18, 20, 24, 30, 100];
    const TO = [16, 20, 24, 26, 30, 34, 36, 38, 100];
    const scaled = (px: number) => {
      if (px <= FROM[0]) return px * 2;
      if (px >= FROM[FROM.length - 1]) return px;
      const i = FROM.findIndex((f) => f >= px);
      const t = (px - FROM[i - 1]) / (FROM[i] - FROM[i - 1]);
      return TO[i - 1] + t * (TO[i] - TO[i - 1]);
    };
    const all = [...document.querySelectorAll<HTMLElement>("body *")];
    const sizes = all.map((el) => parseFloat(getComputedStyle(el).fontSize));
    all.forEach((el, i) => (el.style.fontSize = `${scaled(sizes[i])}px`));

    const problems: string[] = [];
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).split(" ")[0]} "${(el.textContent ?? "").trim().slice(0, 30)}"`;
    const root = document.scrollingElement!;
    if (root.scrollWidth > window.innerWidth + 1) problems.push(`page scrolls sideways: ${root.scrollWidth}`);
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || !el.offsetParent) continue;
      if (el.closest(".sr-only")) continue; // screen-reader text is clipped on purpose
      if (!el.textContent?.trim() || el.children.length > 0) continue;
      const hides = (v: string) => v === "hidden" || v === "clip";
      if (cs.textOverflow === "ellipsis") continue; // a deliberate one-line cut
      if (hides(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) problems.push(`cut sideways: ${name(el)}`);
      if (hides(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) problems.push(`cut below: ${name(el)}`);
      // Visible overflow is no better: the text itself ending outside its box (a fixed height).
      // A third of a line of slack: tight headings let accents overhang a little by design.
      else if (!el.closest('[data-testid="google-button"]')) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        const slack = parseFloat(cs.fontSize) / 3;
        if (text.bottom > box.bottom + slack || text.top < box.top - slack || text.right > box.right + 2 || text.left < box.left - 2)
          problems.push(`spills out: ${name(el)}`);
      }
      const r = el.getBoundingClientRect();
      if (r.right > window.innerWidth + 1) problems.push(`past the right edge: ${name(el)}`);
    }
    for (const group of document.querySelectorAll('[role="group"], nav')) {
      const items = [...group.querySelectorAll(":scope > button, :scope > a")].map((b) => b.getBoundingClientRect());
      for (let i = 0; i < items.length; i++)
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) problems.push(`overlap in ${name(group)}`);
        }
    }
    return problems;
  });
}

test.describe("long text at 320 px and 200% text size", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const lang of ["en", "lt", "ca"] as const) {
    test.describe(lang, () => {
      test.beforeEach(async ({ page }) => {
        await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [LANG_KEY, lang]);
      });

      test("the menu", async ({ page }) => {
        await setup(page, { gate: false });
        await page.goto("/");
        await menuButton(page).click();
        expect(await stress(page)).toEqual([]);
      });

      test("Scan and the List", async ({ page }) => {
        await setup(page, { gate: false });
        await page.goto("/");
        await expect(shutter(page)).toBeVisible();
        expect(await stress(page)).toEqual([]);
        await page.goto("/");
        await listButton(page).click();
        await expect(page.getByRole("button", { name: anyLang((s) => s.list.search) })).toBeVisible();
        expect(await stress(page)).toEqual([]);
      });

      test("the waiting list pop-up", async ({ page }) => {
        await setup(page, { gate: false });
        await page.goto("/");
        await page.getByRole("button", { name: anyLang((s) => s.waitlist.button) }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        expect(await stress(page)).toEqual([]);
      });

      test("the account drawer and the sign-in sheet", async ({ page }) => {
        await setup(page);
        await page.goto("/");
        await shutter(page).click();
        await expect(google(page)).toBeVisible();
        expect(await stress(page)).toEqual([]);
      });

      test("the signed-in account drawer", async ({ page }) => {
        await setup(page, { signedIn: true });
        await page.goto("/");
        await profileIn(page).click();
        await expect(drawer(page).getByRole("button", { name: anyLang((s) => s.account.logOut) })).toBeVisible();
        expect(await stress(page)).toEqual([]);
      });

      test("How it works", async ({ page }) => {
        await setup(page, { gate: false });
        await page.goto("/");
        await menuButton(page).click();
        await menu(page).getByRole("button", { name: anyLang((s) => s.menu.howItWorks) }).click();
        await expect(page.getByRole("heading", { name: anyLang((s) => s.how.title), level: 1 })).toBeVisible();
        expect(await stress(page)).toEqual([]);
      });
    });
  }
});

test.describe("long text: the PC header at its narrowest (1024 px)", () => {
  test.use({ viewport: { width: 1024, height: 768 } });
  test("nothing cut or overlapping", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "PC only");
    await setup(page, { gate: false });
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: anyLang((s) => s.waitlistPage.nav) })).toBeVisible();
    expect(await stress(page)).toEqual([]);
  });
});
