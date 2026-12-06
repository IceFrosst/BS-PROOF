/*
 * UI checkpoint 6 (docs/ui/UPDATES-06.md, founder 2026-12-06): Google sign-in, the account
 * menu, History, past scans and deleting one.
 *
 * Nothing real is contacted and the app has no test switch. The e2e build carries fake public
 * sign-in values (NEXT_PUBLIC_SUPABASE_URL=https://e2e-fake.supabase.co, …; see
 * .github/workflows/dashboard.yml), and page.route serves:
 *   - a fake Google Identity Services script (its button, a credential, or a closed window);
 *   - fake Supabase Auth (sign-in, log out);
 *   - GET /api/scan with `photo_sign_in_required: true`, POST /api/scan and /api/history*.
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const SUPABASE = "https://e2e-fake.supabase.co";
const STORAGE_KEY = "sb-e2e-fake-auth-token";
const EMAIL = "jan@example.com";

function example(name: string): { status: number; body: Record<string, unknown> } {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { status: e.http_status, body: e.body };
}

function session() {
  return {
    access_token: "e2e-access",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "e2e-refresh",
    user: {
      id: "11111111-1111-4111-8111-111111111111",
      aud: "authenticated",
      role: "authenticated",
      email: EMAIL,
      app_metadata: { provider: "google", providers: ["google"] },
      user_metadata: {},
      identities: [],
      created_at: "2026-01-01T00:00:00Z",
    },
  };
}

/** Google's script, faked: its button, then a credential ("success"), nothing ("hang"), or a closed window ("cancel"). */
const FAKE_GIS = `(() => {
  let cfg = null;
  window.google = { accounts: { id: {
    initialize(c) { cfg = c; },
    renderButton(el, opts) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Sign in with Google";
      b.dataset.theme = opts.theme;
      b.dataset.width = String(opts.width);
      b.style.cssText = "height:40px;border-radius:20px;width:" + opts.width + "px";
      b.onclick = () => {
        if (opts.click_listener) opts.click_listener();
        const mode = window.__gisMode || "success";
        if (mode === "success") setTimeout(() => cfg.callback({ credential: "fake-id-token" }), 50);
        if (mode === "cancel") {
          const real = document.hasFocus.bind(document);
          document.hasFocus = () => false;
          setTimeout(() => { document.hasFocus = real; }, 400);
        }
      };
      el.appendChild(b);
    },
    disableAutoSelect() {},
  } } };
})();`;

interface Item {
  id: string;
  created_at: string;
  source: "photo" | "manual";
  has_photo: boolean;
  ingredients: Array<{ ingredient_label: string; form_label: string | null; status: string }>;
}

function item(n: number, source: "photo" | "manual", date: Date, names: string[]): Item {
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`,
    created_at: date.toISOString(),
    source,
    has_photo: source === "photo",
    ingredients: names.map((ingredient_label) => ({ ingredient_label, form_label: null, status: "graded_draft" })),
  };
}

interface Setup {
  signedIn?: boolean;
  gate?: boolean;
  gis?: "success" | "hang" | "cancel";
  signInStatus?: number | "abort";
  scans?: Array<{ status: number; body: unknown }>;
  history?: Item[] | { status: number };
  historyDelayMs?: number;
  deleteStatus?: number[];
  deleteDelayMs?: number;
  logoutDelayMs?: number;
}

/** Fakes for one test; returns what was sent. */
async function setup(page: Page, o: Setup = {}) {
  const sent = { scans: [] as Array<{ auth: string | undefined; type: string }>, deletes: [] as string[], historyAuth: [] as Array<string | undefined>, signIns: 0 };
  const items = Array.isArray(o.history) ? [...o.history] : [];
  if (o.signedIn) {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(session())]);
  }
  if (o.gis) await page.addInitScript((mode) => ((window as unknown as { __gisMode: string }).__gisMode = mode), o.gis);

  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ contentType: "text/javascript", body: FAKE_GIS }));
  await page.route(`${SUPABASE}/**`, async (route: Route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/auth/v1/token") {
      sent.signIns += 1;
      if (o.signInStatus === "abort") return route.abort("internetdisconnected");
      if (o.signInStatus && o.signInStatus !== 200) return route.fulfill({ status: o.signInStatus, json: { error: "invalid_grant" } });
      return route.fulfill({ json: session() });
    }
    if (url.pathname === "/auth/v1/logout") {
      if (o.logoutDelayMs) await new Promise((r) => setTimeout(r, o.logoutDelayMs));
      return route.fulfill({ status: 204, body: "" });
    }
    if (url.pathname.startsWith("/storage/v1/object/sign/")) {
      return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#6b6a65"/></svg>' });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  await page.route("**/api/scan/", async (route: Route) => {
    if (route.request().method() === "GET") {
      const res = await route.fetch();
      return route.fulfill({ response: res, json: { ...(await res.json()), photo_sign_in_required: o.gate ?? true } });
    }
    const headers = route.request().headers();
    sent.scans.push({ auth: headers.authorization, type: headers["content-type"] ?? "" });
    const answers = o.scans ?? [example("manual-creatine-monohydrate")];
    const answer = answers[Math.min(sent.scans.length - 1, answers.length - 1)];
    return route.fulfill({ status: answer.status, json: answer.body });
  });
  await page.route("**/api/waitlist/", (route) =>
    route.request().method() === "GET" ? route.fulfill({ json: { waitlist_available: true } }) : route.fulfill({ json: { status: "joined" } }),
  );
  await page.route("**/api/history/**", async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    sent.historyAuth.push(req.headers().authorization);
    if (o.historyDelayMs) await new Promise((r) => setTimeout(r, o.historyDelayMs));
    if (!Array.isArray(o.history) && o.history) return route.fulfill({ status: o.history.status, json: { status: "x", error: "x" } });
    const id = url.pathname.split("/").filter(Boolean)[2];
    if (!id) {
      const before = url.searchParams.get("before");
      const rest = before ? items.filter((i) => i.created_at < before) : items;
      const page20 = rest.slice(0, 20);
      return route.fulfill({ json: { status: "ok", scans: page20, next: rest.length > 20 ? page20[19].created_at : null } });
    }
    if (req.method() === "DELETE") {
      sent.deletes.push(id);
      if (o.deleteDelayMs) await new Promise((r) => setTimeout(r, o.deleteDelayMs));
      const status = o.deleteStatus?.[sent.deletes.length - 1] ?? 200;
      if (status === 200) items.splice(items.findIndex((i) => i.id === id), 1);
      return route.fulfill({ status, json: status === 200 ? { status: "deleted" } : { status: "failed", error: "x" } });
    }
    const it = items.find((i) => i.id === id);
    if (!it) return route.fulfill({ status: 404, json: { status: "not_found", error: "x" } });
    const scan = { ...example(it.source === "photo" ? "photo-creatine-label" : "manual-vitamin-d3").body, run_id: id };
    return route.fulfill({
      json: { status: "ok", id, created_at: it.created_at, scan, photo_url: it.has_photo ? `${SUPABASE}/storage/v1/object/sign/scan-images/${id}/original.jpg?token=t` : null },
    });
  });
  return sent;
}

const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const gallery = (page: Page) => page.getByRole("button", { name: "Choose a photo from your gallery" });
const sheet = (page: Page) => page.getByRole("dialog", { name: "Sign in to scan" });
const drawer = (page: Page) => page.getByRole("navigation", { name: "Account" });
const google = (page: Page) => page.getByRole("button", { name: "Sign in with Google" });
const profileOut = (page: Page) => page.getByRole("button", { name: "Account menu, signed out" });
const profileIn = (page: Page) => page.getByRole("button", { name: "Account menu", exact: true });
const historyRegion = (page: Page) => page.getByRole("region", { name: "History" });

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: theme }).click();
  await page.keyboard.press("Escape");
}

/** On the List: Creatine, monohydrate, Search grades (as checkpoint2.spec.ts). */
async function searchCreatine(page: Page) {
  await page.getByRole("button", { name: /^Supplement / }).click();
  await page.getByRole("button", { name: "Creatine", exact: true }).click();
  await page.getByRole("button", { name: /^Form / }).click();
  await page.getByRole("button", { name: "Creatine monohydrate", exact: true }).click();
  await page.getByRole("button", { name: "Search grades" }).click();
}

async function openHistory(page: Page) {
  await profileIn(page).click();
  await drawer(page).getByRole("button", { name: "History" }).click();
  await expect(historyRegion(page)).toBeVisible();
}

const NOW = new Date(2026, 11, 6, 11, 42);
const ITEMS = [
  item(3, "photo", NOW, ["Creatine", "Vitamin D"]),
  item(2, "manual", new Date(2026, 11, 5, 9, 3), ["Vitamin D"]),
  item(1, "manual", new Date(2026, 11, 1, 18, 30), ["Creatine"]),
];

test.describe("signed out", () => {
  test("the shutter and the gallery button open the sign-in sheet and capture nothing", async ({ page }) => {
    const sent = await setup(page);
    let chooser = false;
    page.on("filechooser", () => void (chooser = true));
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    await expect(sheet(page)).toHaveCount(0); // opening Scan alone shows no prompt

    await shutter(page).click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByRole("heading", { name: "Sign in to scan" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(shutter(page)).toBeFocused();

    await gallery(page).click();
    await expect(sheet(page)).toBeVisible();
    await sheet(page).getByRole("button", { name: "Close" }).click();
    await expect(gallery(page)).toBeFocused();
    expect(chooser).toBe(false);
    expect(sent.scans).toEqual([]);
  });

  test("the List, How it works and the waiting list work signed out", async ({ page }) => {
    const sent = await setup(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await searchCreatine(page);
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(sent.scans).toHaveLength(1);
    expect(sent.scans[0].auth).toBeUndefined();
    // Signed out: no "isn't in your History" note.
    await expect(page.getByText("This scan isn't in your History.")).toHaveCount(0);

    await page.getByRole("button", { name: "Waiting List" }).click();
    await expect(page.getByRole("dialog", { name: "Join the waiting list" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("button", { name: "How it works" }).click();
    await expect(page.getByRole("heading", { name: "How a grade is made", level: 1 })).toBeVisible();
  });

  test("the account menu signed out: the text, Google's button and what we store, nothing else", async ({ page }) => {
    await setup(page);
    await page.goto("/");
    await profileOut(page).click();
    const nav = drawer(page);
    await expect(nav).toBeVisible();
    await expect(nav.getByText("Sign in to scan labels with your camera.", { exact: false })).toBeVisible();
    await expect(google(page)).toBeVisible();
    await expect(nav.getByText("We store your Google account's email", { exact: false })).toBeVisible();
    for (const name of ["History", "Settings", "Log out"]) await expect(nav.getByRole("button", { name })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(nav).toHaveCount(0);
    await expect(profileOut(page)).toBeFocused();
  });

  test("the profile button closes the menu; the menu closes the account drawer", async ({ page }) => {
    await setup(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Menu" })).toBeVisible();
    // The menu covers the page: its scrim is what a tap outside hits. The profile button is
    // under it, so the menu is closed first by Escape, then the profile opens the drawer.
    await page.keyboard.press("Escape");
    await profileOut(page).click();
    await expect(drawer(page)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu" })).toHaveCount(0);
  });
});

test.describe("signing in", () => {
  test("signed in from the sheet: it closes on Scan, nothing is captured by itself, the tile shows the initial", async ({ page }) => {
    const sent = await setup(page, { gis: "success" });
    await page.goto("/");
    await shutter(page).click();
    await google(page).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(profileIn(page)).toHaveText("J");
    await expect(shutter(page)).toBeFocused();
    expect(sent.signIns).toBe(1);
    expect(sent.scans).toEqual([]);
    // Pressed again: the photo is sent with the session's token.
    await shutter(page).click();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(sent.scans[0].auth).toBe("Bearer e2e-access");
  });

  test("waiting: the button is replaced by 'Waiting for Google…'", async ({ page }) => {
    await setup(page, { gis: "hang" });
    await page.goto("/");
    await shutter(page).click();
    await google(page).click();
    await expect(sheet(page).getByRole("status").filter({ hasText: "Waiting for Google…" })).toBeVisible();
    await expect(google(page)).toBeHidden();
  });

  test("cancelled is a neutral note, not an error, and the button stays", async ({ page }) => {
    await setup(page, { gis: "cancel" });
    await page.goto("/");
    await shutter(page).click();
    await google(page).click();
    const note = sheet(page).getByRole("status").filter({ hasText: "Sign-in was cancelled. You can try again whenever you like." });
    await expect(note).toBeVisible({ timeout: 10_000 });
    await expect(sheet(page).getByRole("alert")).toHaveCount(0);
    await expect(google(page)).toBeVisible();
  });

  test("failed is the yellow alert, never raw text", async ({ page }) => {
    await setup(page, { gis: "success", signInStatus: 400 });
    await page.goto("/");
    await shutter(page).click();
    await google(page).click();
    await expect(sheet(page).getByRole("alert")).toHaveText("Sign-in didn't work. Please try again.");
    await expect(page.getByText("invalid_grant")).toHaveCount(0);
    await expect(google(page)).toBeVisible();
  });

  test("no connection is the yellow alert", async ({ page, context }) => {
    await setup(page, { gis: "success", signInStatus: "abort" });
    await page.goto("/");
    await shutter(page).click();
    await expect(google(page)).toBeVisible();
    await context.setOffline(true);
    await google(page).click();
    await expect(sheet(page).getByRole("alert")).toHaveText("No connection. Check your internet and try again.");
    await context.setOffline(false);
  });

  test("the session ended during a photo scan: the photo is kept and sent once signed in again", async ({ page }) => {
    const sent = await setup(page, {
      signedIn: true,
      gis: "success",
      scans: [{ status: 401, body: { status: "sign_in_required", error: "x" } }, example("photo-creatine-label")],
    });
    await page.goto("/");
    await expect(profileIn(page)).toHaveText("J");
    await shutter(page).click();
    await expect(sheet(page)).toBeVisible({ timeout: 15_000 });
    await expect(sheet(page).getByRole("status").filter({ hasText: "Your session ended. Sign in again to continue." })).toBeVisible();
    await expect(profileOut(page)).toBeAttached();
    await google(page).click();
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(sent.scans).toHaveLength(2);
    expect(sent.scans[1].type).toContain("multipart/form-data");
    expect(sent.scans[1].auth).toBe("Bearer e2e-access");
  });

  test("closing the sheet drops a kept photo: nothing is sent", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, scans: [{ status: 401, body: { status: "sign_in_required", error: "x" } }] });
    await page.goto("/");
    await shutter(page).click();
    await expect(sheet(page)).toBeVisible({ timeout: 15_000 });
    await sheet(page).getByRole("button", { name: "Choose from the list" }).click();
    await expect(page.getByRole("button", { name: "Search grades" })).toBeVisible();
    expect(sent.scans).toHaveLength(1);
  });
});

test.describe("signed in", () => {
  test("the drawer: account row, History, Settings, and a red Log out at the bottom", async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    await profileIn(page).click();
    const nav = drawer(page);
    await expect(nav.getByText(EMAIL)).toBeVisible();
    await expect(nav.getByRole("heading", { name: "Account" })).toBeFocused();
    const logOut = nav.getByRole("button", { name: "Log out" });
    const navBox = (await nav.boundingBox())!;
    const outBox = (await logOut.boundingBox())!;
    expect(navBox.y + navBox.height - (outBox.y + outBox.height)).toBeLessThan(40);
    await expect(logOut).toHaveCSS("color", "rgb(179, 38, 30)");

    await nav.getByRole("button", { name: "Settings" }).click();
    const settings = page.getByRole("region", { name: "Settings" });
    await expect(settings).toBeVisible();
    await expect(settings.getByRole("button", { name: "Back to account menu" })).toBeFocused();
    await settings.getByRole("button", { name: "Back to account menu" }).click();
    await expect(nav.getByRole("button", { name: "Settings" })).toBeFocused();
  });

  test("Log out disables itself, then ends on Scan, signed out", async ({ page }) => {
    await setup(page, { signedIn: true, logoutDelayMs: 600 });
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await profileIn(page).click();
    await drawer(page).getByRole("button", { name: "Log out" }).click();
    const busy = drawer(page).getByRole("button", { name: "Signing out…" });
    await expect(busy).toBeDisabled();
    await expect(drawer(page)).toHaveCount(0);
    await expect(profileOut(page)).toBeVisible();
    await expect(shutter(page)).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBeNull();
  });

  test("a List search not saved shows the note; one saved does not", async ({ page }) => {
    const notSaved = { ...example("manual-creatine-monohydrate").body, history: { saved: false, reason: "failed" } };
    const saved = { ...example("manual-creatine-monohydrate").body, history: { saved: true } };
    await setup(page, { signedIn: true, scans: [{ status: 200, body: notSaved }, { status: 200, body: saved }] });
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await searchCreatine(page);
    await expect(page.getByRole("note").filter({ hasText: "This scan isn't in your History. The result is still shown here." })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Scan another supplement" }).click();
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await searchCreatine(page);
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("This scan isn't in your History.")).toHaveCount(0);
  });

  test("a List search whose session ended: the note, then signed out", async ({ page }) => {
    const body = { ...example("manual-creatine-monohydrate").body, history: { saved: false, reason: "session_ended" } };
    await setup(page, { signedIn: true, scans: [{ status: 200, body }] });
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await searchCreatine(page);
    await expect(page.getByText("This scan isn't in your History.", { exact: false })).toBeVisible({ timeout: 15_000 });
    await expect(profileOut(page)).toBeVisible();
    await profileOut(page).click();
    await expect(drawer(page).getByRole("status").filter({ hasText: "Your session ended." })).toBeVisible();
  });
});

test.describe("History", () => {
  test("loading, then the list newest first with each entry's line", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, history: ITEMS, historyDelayMs: 800 });
    await page.goto("/");
    await openHistory(page);
    await expect(historyRegion(page).locator('[aria-busy="true"]')).toBeVisible();
    const entries = historyRegion(page).getByRole("button").filter({ hasText: /scan|search/ });
    await expect(entries).toHaveCount(3);
    await expect(entries.nth(0)).toContainText("6 Dec 2026, 11:42");
    await expect(entries.nth(0)).toContainText("Photo scan · Creatine, Vitamin D");
    await expect(entries.nth(1)).toContainText("List search · Vitamin D");
    await expect(entries.nth(2)).toContainText("1 Dec 2026, 18:30");
    expect(sent.historyAuth[0]).toBe("Bearer e2e-access");
    await expect(historyRegion(page).getByRole("button", { name: "Back to account menu" })).toBeFocused();
  });

  test("empty: 'No scans yet' and Scan a supplement goes to Scan", async ({ page }) => {
    await setup(page, { signedIn: true, history: [] });
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await openHistory(page);
    await expect(historyRegion(page).getByRole("heading", { name: "No scans yet" })).toBeVisible();
    await historyRegion(page).getByRole("button", { name: "Scan a supplement" }).click();
    await expect(drawer(page)).toHaveCount(0);
    await expect(shutter(page)).toBeVisible();
  });

  test("failed: 'We couldn't load your history' and Try again", async ({ page }) => {
    await setup(page, { signedIn: true, history: { status: 502 } });
    await page.goto("/");
    await openHistory(page);
    await expect(historyRegion(page).getByRole("heading", { name: "We couldn't load your history" })).toBeVisible();
    await expect(historyRegion(page).getByRole("button", { name: "Try again" })).toBeVisible();
  });

  test("session ended: 'Sign in to see your history', the note and Google's button", async ({ page }) => {
    await setup(page, { signedIn: true, history: { status: 401 } });
    await page.goto("/");
    await openHistory(page);
    await expect(historyRegion(page).getByRole("heading", { name: "Sign in to see your history" })).toBeVisible();
    await expect(historyRegion(page).getByRole("status").filter({ hasText: "Your session ended. Sign in again to continue." })).toBeVisible();
    await expect(historyRegion(page).getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  });

  test("a long list loads more at its end", async ({ page }) => {
    const many = Array.from({ length: 25 }, (_, i) => item(100 - i, "manual", new Date(2026, 10, 30 - i, 10, 0), ["Creatine"]));
    await setup(page, { signedIn: true, history: many });
    await page.goto("/");
    await openHistory(page);
    const entries = historyRegion(page).getByRole("button").filter({ hasText: "List search" });
    await expect(entries).toHaveCount(20);
    await entries.nth(19).scrollIntoViewIfNeeded();
    await expect(entries).toHaveCount(25);
  });

  test("a past scan: the saved grades, 'From your history' and back to History", async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    await openHistory(page);
    await historyRegion(page).getByRole("button").filter({ hasText: "Photo scan" }).click();
    await expect(drawer(page)).toHaveCount(0);
    const card = page.getByRole("region", { name: "Scan details" });
    await expect(card.getByRole("heading", { name: "From your history" })).toBeVisible();
    await expect(card).toContainText("6 Dec 2026, 11:42");
    await expect(card).toContainText("Photo scan");
    await expect(card).toContainText("These grades are as they were on 6 Dec 2026. They may have changed since.");
    // The same Grades screen and its display rules: the ingredient sections and the draft note.
    await expect(page.getByRole("heading", { name: "Ingredients", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /Creatine/ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete this scan" })).toBeVisible();
    await page.getByRole("button", { name: "History", exact: true }).click();
    await expect(historyRegion(page)).toBeVisible();
    await expect(historyRegion(page).getByRole("button", { name: "Back to account menu" })).toBeFocused();
  });

  test("an entry already gone leaves the list", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    await openHistory(page);
    // Gone on the server after the list was read.
    await page.route("**/api/history/aaaaaaaa-aaaa-4aaa-8aaa-000000000002/", (route) => route.fulfill({ status: 404, json: { status: "not_found", error: "x" } }));
    await historyRegion(page).getByRole("button").filter({ hasText: "List search · Vitamin D" }).click();
    await expect(historyRegion(page).getByRole("button").filter({ hasText: "List search · Vitamin D" })).toHaveCount(0);
    expect(sent.deletes).toEqual([]);
  });
});

test.describe("deleting a past scan", () => {
  async function openPast(page: Page, filter = "Photo scan") {
    await page.goto("/");
    await openHistory(page);
    await historyRegion(page).getByRole("button").filter({ hasText: filter }).click();
    await expect(page.getByRole("button", { name: "Delete this scan" })).toBeVisible();
  }

  test("asks first with focus on Keep it; Escape keeps it and returns focus", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, history: ITEMS });
    await openPast(page);
    await page.getByRole("button", { name: "Delete this scan" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Delete this scan?" });
    await expect(dialog).toContainText("This deletes the scan and its photo for good. You can't undo it.");
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Delete this scan" })).toBeFocused();
    expect(sent.deletes).toEqual([]);
  });

  test("a List search's text has no photo", async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await openPast(page, "List search · Vitamin D");
    await page.getByRole("button", { name: "Delete this scan" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("This deletes the scan for good. You can't undo it.");
  });

  test("deleting… then History without the entry, and the toast", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, history: ITEMS, deleteDelayMs: 600 });
    await openPast(page);
    await page.getByRole("button", { name: "Delete this scan" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "Delete scan" }).click();
    await expect(dialog.getByRole("button", { name: "Deleting…" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeDisabled();
    await page.keyboard.press("Escape"); // nothing closes it while deleting
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(historyRegion(page).getByRole("status").filter({ hasText: "Scan deleted." })).toBeVisible();
    await expect(historyRegion(page).getByRole("button").filter({ hasText: "Photo scan" })).toHaveCount(0);
    expect(sent.deletes).toEqual(["aaaaaaaa-aaaa-4aaa-8aaa-000000000003"]);
    await expect(historyRegion(page).getByRole("status").filter({ hasText: "Scan deleted." })).toHaveCount(0, { timeout: 6000 });
  });

  test("couldn't delete: the alert, the dialog stays, and Delete scan works again", async ({ page }) => {
    const sent = await setup(page, { signedIn: true, history: ITEMS, deleteStatus: [502, 200] });
    await openPast(page);
    await page.getByRole("button", { name: "Delete this scan" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "Delete scan" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("We couldn't delete this scan. Please try again.");
    await expect(dialog.getByRole("button", { name: "Delete scan" })).toBeEnabled();
    await dialog.getByRole("button", { name: "Delete scan" }).click();
    await expect(historyRegion(page).getByRole("status").filter({ hasText: "Scan deleted." })).toBeVisible();
    expect(sent.deletes).toHaveLength(2);
  });
});

test.describe("overlays keep focus inside", () => {
  async function tabCycle(page: Page, box: ReturnType<Page["getByRole"]>, steps = 12) {
    for (let i = 0; i < steps; i++) {
      await page.keyboard.press("Tab");
      expect(await box.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < steps; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await box.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  }

  test("the sheet, the drawer and the delete dialog", async ({ page }) => {
    await setup(page, { signedIn: false });
    await page.goto("/");
    await shutter(page).click();
    await expect(google(page)).toBeVisible();
    await tabCycle(page, sheet(page));
    await page.keyboard.press("Escape");

    await profileOut(page).click();
    await expect(google(page)).toBeVisible();
    await tabCycle(page, drawer(page));
  });

  test("the signed-in drawer with History, and the delete dialog", async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    await openHistory(page);
    await tabCycle(page, drawer(page));
    await historyRegion(page).getByRole("button").filter({ hasText: "Photo scan" }).click();
    await page.getByRole("button", { name: "Delete this scan" }).click();
    await tabCycle(page, page.getByRole("alertdialog"), 4);
  });
});

for (const theme of ["Light", "Dark"] as const) {
  test(`axe and Google's button variant in ${theme.toLowerCase()}`, async ({ page }) => {
    await setup(page, { signedIn: false });
    await page.goto("/");
    if (theme === "Dark") await setTheme(page, "Dark");
    await shutter(page).click();
    await expect(google(page)).toHaveAttribute("data-theme", theme === "Dark" ? "filled_black" : "outline");
    await axe(page);
    await page.keyboard.press("Escape");
    await profileOut(page).click();
    await expect(google(page)).toBeVisible();
    await axe(page);
  });

  test(`axe on History, a past scan and the delete dialog in ${theme.toLowerCase()}`, async ({ page }) => {
    await setup(page, { signedIn: true, history: ITEMS });
    await page.goto("/");
    if (theme === "Dark") await setTheme(page, "Dark");
    await openHistory(page);
    await expect(historyRegion(page).getByRole("button").filter({ hasText: "Photo scan" })).toBeVisible();
    await axe(page);
    await historyRegion(page).getByRole("button").filter({ hasText: "Photo scan" }).click();
    await expect(page.getByRole("button", { name: "Delete this scan" })).toBeVisible();
    await axe(page);
    await page.getByRole("button", { name: "Delete this scan" }).click();
    await axe(page);
  });
}

test.describe("PC: inside the 390 px column", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("the drawer and the sheet sit inside the column", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "PC only");
    await setup(page, { signedIn: false });
    await page.goto("/");
    await page.getByRole("button", { name: "Scan a supplement" }).first().click();
    await shutter(page).click();
    const box = (await sheet(page).boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(390);
    expect(box.x).toBeGreaterThanOrEqual((1280 - 390) / 2 - 1);
    await page.keyboard.press("Escape");
    await profileOut(page).click();
    const nav = (await drawer(page).boundingBox())!;
    expect(nav.x + nav.width).toBeLessThanOrEqual((1280 + 390) / 2 + 1);
  });
});
