/*
 * Network fakes for the browser tests (checkpoints 6 and 7): Google's sign-in script, Supabase
 * Auth and the API, served by page.route; nothing real is contacted and the app has no test
 * switch. The e2e build carries fake public sign-in values (https://e2e-fake.supabase.co, …; see
 * .github/workflows/dashboard.yml).
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type Route } from "@playwright/test";

import { stringsFor, type Strings } from "../../lib/ui/strings";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const each = (pick: (s: Strings) => string) => (["en", "lt", "ca"] as const).map((l) => esc(pick(stringsFor(l))));
/** An accessible name in any of the three languages, exactly: tests switch language mid-way. */
export const anyLang = (pick: (s: Strings) => string) => new RegExp(`^(${each(pick).join("|")})$`);
/** The start of a name in any language (the List's pickers: "Supplement Creatine"). */
export const anyLangStart = (pick: (s: Strings) => string) => new RegExp(`^(${each(pick).join("|")}) `);
/** Text containing the phrase in any language. */
export const anyLangText = (pick: (s: Strings) => string) => new RegExp(each(pick).join("|"));

export const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
export const SUPABASE = "https://e2e-fake.supabase.co";
export const STORAGE_KEY = "sb-e2e-fake-auth-token";
export const EMAIL = "jan@example.com";

export function example(name: string): { status: number; body: Record<string, unknown> } {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { status: e.http_status, body: e.body };
}

export function session() {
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
export const FAKE_GIS = `(() => {
  let cfg = null;
  window.google = { accounts: { id: {
    initialize(c) { cfg = c; },
    renderButton(el, opts) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Sign in with Google";
      b.dataset.theme = opts.theme;
      b.dataset.width = String(opts.width);
      b.dataset.locale = opts.locale || "";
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

export interface Item {
  id: string;
  created_at: string;
  source: "photo" | "manual";
  has_photo: boolean;
  ingredients: Array<{ ingredient_label: string; form_label: string | null; status: string }>;
}

export function item(n: number, source: "photo" | "manual", date: Date, names: string[]): Item {
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`,
    created_at: date.toISOString(),
    source,
    has_photo: source === "photo",
    ingredients: names.map((ingredient_label) => ({ ingredient_label, form_label: null, status: "graded_draft" })),
  };
}

export interface Setup {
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
export async function setup(page: Page, o: Setup = {}) {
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
      try {
        const res = await route.fetch();
        return await route.fulfill({ response: res, json: { ...(await res.json()), photo_sign_in_required: o.gate ?? true } });
      } catch {
        return; // the page navigated away mid-request
      }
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

export const shutter = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.scan.shutter) });
export const gallery = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.scan.gallery) });
export const sheet = (page: Page) => page.getByRole("dialog", { name: anyLang((s) => s.signIn.title) });
export const drawer = (page: Page) => page.getByRole("navigation", { name: anyLang((s) => s.account.label) });
export const google = (page: Page) => page.getByRole("button", { name: "Sign in with Google" });
export const profileOut = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.header.profileOut) });
export const profileIn = (page: Page) => page.getByRole("button", { name: anyLang((s) => s.header.profileIn) });
export const historyRegion = (page: Page) => page.getByRole("region", { name: anyLang((s) => s.history.title) });

export async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

export async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: anyLang((s) => s.header.openMenu) }).click();
  await page.getByRole("button", { name: anyLang((s) => (theme === "Light" ? s.menu.light : s.menu.dark)) }).click();
  await page.keyboard.press("Escape");
}

/** On the List: Creatine, monohydrate, Search grades (as checkpoint2.spec.ts). */
export async function searchCreatine(page: Page) {
  await page.getByRole("button", { name: anyLangStart((s) => s.list.supplement) }).click();
  await page.getByRole("button", { name: "Creatine", exact: true }).click();
  await page.getByRole("button", { name: anyLangStart((s) => s.list.form) }).click();
  await page.getByRole("button", { name: "Creatine monohydrate", exact: true }).click();
  await page.getByRole("button", { name: anyLang((s) => s.list.search) }).click();
}

export async function openHistory(page: Page) {
  await profileIn(page).click();
  await drawer(page).getByRole("button", { name: anyLang((s) => s.account.history) }).click();
  await expect(historyRegion(page)).toBeVisible();
}

export const NOW = new Date(2026, 11, 6, 11, 42);
export const ITEMS = [
  item(3, "photo", NOW, ["Creatine", "Vitamin D"]),
  item(2, "manual", new Date(2026, 11, 5, 9, 3), ["Vitamin D"]),
  item(1, "manual", new Date(2026, 11, 1, 18, 30), ["Creatine"]),
];
