/*
 * Checkpoint 6 (docs/ui/UPDATES-06.md, founder 2026-12-06): the profile initial, History's
 * dates and lines, the "isn't in your History" rule, what a sign-in answer shows, the copy
 * rules, and the browser auth store (supabase-js faked).
 */
import fs from "node:fs";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ScanResponse } from "@/lib/api/contract";
import { initialOf } from "@/lib/ui/account";
import { dateAndTime, dateOnly, entryLine, historyFailure, ingredientNames, showNotSaved } from "@/lib/ui/history";
import { readScanAnswer } from "@/lib/ui/scan-answer";
import { stringsFor } from "@/lib/ui/strings";

const strings = stringsFor("en");

describe("the profile initial (UPDATES-06 §3; founder 2026-12-06)", () => {
  it.each([
    ["jan@example.com", "J"],
    ["Ana@example.com", "A"],
    ["élodie@example.fr", "É"],
    ["7even@example.com", "7"],
    ["_x.y@example.com", "X"],
    ["+tag@example.com", "T"],
    ["...@...", null],
    ["", null],
    [null, null],
  ])("%s -> %s", (email, initial) => {
    expect(initialOf(email)).toBe(initial);
  });
});

describe("History dates and lines (UPDATES-06 §4-5)", () => {
  it("local date and time, the design's format", () => {
    const local = new Date(2026, 11, 6, 11, 42).toISOString();
    expect(dateAndTime(local, "en")).toBe("6 Dec 2026, 11:42");
    expect(dateOnly(local, "en")).toBe("6 Dec 2026");
    expect(dateOnly(new Date(2026, 8, 3, 9, 5).toISOString(), "en")).toBe("3 Sep 2026");
    expect(dateAndTime(new Date(2026, 0, 1, 0, 5).toISOString(), "en")).toBe("1 Jan 2026, 00:05");
    expect(dateAndTime("not a date", "en")).toBe("");
  });

  it("Lithuanian and Catalan dates are the browser's standard short forms (UPDATES-07 §3)", () => {
    const local = new Date(2026, 11, 6, 11, 42).toISOString();
    const day = { day: "numeric", month: "short", year: "numeric" } as const;
    const time = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;
    for (const [lang, locale] of [["lt", "lt"], ["ca", "ca"]] as const) {
      expect(dateOnly(local, lang)).toBe(new Intl.DateTimeFormat(locale, day).format(new Date(local)));
      expect(dateAndTime(local, lang)).toBe(new Intl.DateTimeFormat(locale, { ...day, ...time }).format(new Date(local)));
      expect(dateAndTime(local, lang)).not.toBe(dateAndTime(local, "en"));
      expect(dateAndTime(local, lang)).toContain("11:42");
      expect(dateAndTime("not a date", lang)).toBe("");
    }
  });

  it("entry lines name ingredients, never forms (founder 2026-12-06)", () => {
    const ing = (ingredient_label: string, form_label: string | null) => ({ ingredient_label, form_label, status: "graded_draft" as const });
    expect(entryLine({ source: "photo", ingredients: [ing("Creatine", "Creatine monohydrate"), ing("Vitamin D", "Vitamin D3")] }, strings)).toBe("Photo scan · Creatine, Vitamin D");
    expect(entryLine({ source: "manual", ingredients: [ing("Vitamin D", "Vitamin D3 (cholecalciferol)")] }, strings)).toBe("List search · Vitamin D");
    expect(entryLine({ source: "manual", ingredients: [] }, strings)).toBe("List search");
    expect(ingredientNames([{ ingredient_label: "A" }, { ingredient_label: "A" }, { ingredient_label: "B" }])).toBe("A, B");
  });

  it("History answers: 401 session ended, 404 gone, the rest failed", () => {
    expect(historyFailure(401)).toBe("session_ended");
    expect(historyFailure(404)).toBe("not_found");
    expect(historyFailure(503)).toBe("failed");
    expect(historyFailure(502)).toBe("failed");
    expect(historyFailure(null)).toBe("failed");
  });
});

describe("the 'isn't in your History' note (UPDATES-06 §6)", () => {
  const answer = (history: ScanResponse["history"]) => ({ history }) as ScanResponse;
  it("only for a person signed in when the scan was sent, never for 'signed out'", () => {
    expect(showNotSaved(answer({ saved: false, reason: "failed" }), true)).toBe(true);
    expect(showNotSaved(answer({ saved: false, reason: "unavailable" }), true)).toBe(true);
    expect(showNotSaved(answer({ saved: false, reason: "session_ended" }), true)).toBe(true);
    expect(showNotSaved(answer({ saved: false, reason: "signed_out" }), true)).toBe(false);
    expect(showNotSaved(answer({ saved: true }), true)).toBe(false);
    expect(showNotSaved(answer({ saved: false, reason: "failed" }), false)).toBe(false);
    expect(showNotSaved(answer(undefined), true)).toBe(false);
  });
});

describe("sign-in answers of POST /api/scan", () => {
  it("a photo's 401 sign_in_required asks to sign in; 503 sign_in_unavailable is the paused screen", () => {
    expect(readScanAnswer({ http: 401, body: { status: "sign_in_required" } }, "photo")).toEqual({ ok: false, signIn: true });
    expect(readScanAnswer({ http: 503, body: { status: "sign_in_unavailable" } }, "photo")).toEqual({ ok: false, error: "paused" });
    // A typed scan never needs sign-in: anything like this is unexpected.
    expect(readScanAnswer({ http: 401, body: { status: "sign_in_required" } }, "typed")).toEqual({ ok: false, error: "generic" });
  });
});

describe("what the copy says (UPDATES-06 §7)", () => {
  /** Every string the app can show (functions called with a placeholder). */
  function all(value: unknown): string[] {
    if (typeof value === "string") return [value];
    if (typeof value === "function") return [String((value as (...a: string[]) => unknown)("X", "X"))];
    if (value && typeof value === "object") return Object.values(value).flatMap(all);
    return [];
  }
  const shown = all(strings).join("\n");
  const components = ["SignIn", "SignInSheet", "AccountDrawer", "HistoryPanel", "PastScan"]
    .map((f) => fs.readFileSync(path.join(process.cwd(), "components", `${f}.tsx`), "utf8"))
    .join("\n");

  it("no promise of emails or notifications, no account deletion, no delete-all, search or filter", () => {
    for (const banned of [/we(?:'|’)ll (?:email|notify|send)/i, /notif/i, /delete (?:your )?account/i, /account deletion/i, /delete all/i, /clear (?:all|history)/i, /filter/i]) {
      expect(shown).not.toMatch(banned);
    }
  });

  it("the data sentence is the design's, word for word, and the only one", () => {
    expect(strings.signIn.data).toBe("We store your Google account's email and an account id, and your scans, including photos, kept private to you.");
    expect(shown.match(/We store/g)).toHaveLength(1);
  });

  it("deleting is never described as anything softer", () => {
    expect(strings.deleteScan.withPhoto).toContain("for good");
    expect(strings.deleteScan.withoutPhoto).toContain("for good");
  });

  it("the drawn Google button is not copied: no four-colour G, and its label comes only from Google", () => {
    expect(components).not.toContain("#EA4335");
    expect(shown).not.toMatch(/Sign in with Google/);
  });
});

/* ------------------------------------------------------------ the auth store */

const fake = vi.hoisted(() => {
  type Listener = (event: string, session: unknown) => void;
  const state = {
    session: null as null | { access_token: string; user: { email: string } },
    listeners: [] as Listener[],
    signInError: false,
    calls: [] as string[],
  };
  const notify = (event: string) => state.listeners.forEach((l) => l(event, state.session));
  const client = {
    auth: {
      onAuthStateChange: (l: Listener) => {
        state.listeners.push(l);
        return { data: { subscription: { unsubscribe() {} } } };
      },
      getSession: async () => ({ data: { session: state.session } }),
      signInWithIdToken: async ({ token, nonce }: { token: string; nonce: string }) => {
        state.calls.push(`signIn:${token}:${nonce}`);
        if (state.signInError) return { data: { session: null }, error: new Error("bad") };
        state.session = { access_token: "access-1", user: { email: "jan@example.com" } };
        notify("SIGNED_IN");
        return { data: { session: state.session }, error: null };
      },
      signOut: async (opts?: { scope?: string }) => {
        state.calls.push(`signOut:${opts?.scope ?? "global"}`);
        state.session = null;
        notify("SIGNED_OUT");
        return { error: null };
      },
    },
  };
  return { state, client, notify };
});

vi.mock("@supabase/supabase-js", () => ({ createClient: () => fake.client }));

describe("the browser auth store (lib/auth/browser.ts)", () => {
  const KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_GOOGLE_CLIENT_ID"] as const;
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of KEYS) saved[k] = process.env[k];
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://fake.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "client.apps.googleusercontent.com";
    fake.state.session = null;
    fake.state.listeners = [];
    fake.state.signInError = false;
    fake.state.calls = [];
    vi.resetModules();
  });
  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  async function store() {
    const m = await import("@/lib/auth/browser");
    m.subscribe(() => undefined);
    await m.accessToken();
    return m;
  }

  it("not configured: signed out for good, no token, no client", async () => {
    delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const m = await store();
    expect(m.signInConfigured()).toBe(false);
    expect(m.getState()).toEqual({ status: "signed_out", ended: false });
    expect(await m.authHeader()).toEqual({});
  });

  it("signs in with the ID token and the raw nonce; the token goes on requests", async () => {
    const m = await store();
    expect(m.getState()).toEqual({ status: "signed_out", ended: false });
    expect(await m.signInWithGoogle("id-token", "raw-nonce")).toBe("ok");
    expect(fake.state.calls).toContain("signIn:id-token:raw-nonce");
    expect(m.getState()).toEqual({ status: "signed_in", email: "jan@example.com" });
    expect(await m.authHeader()).toEqual({ authorization: "Bearer access-1" });
  });

  it("a refused sign-in is 'failed', never raw text", async () => {
    const m = await store();
    fake.state.signInError = true;
    expect(await m.signInWithGoogle("id-token", "n")).toBe("failed");
    expect(m.getState().status).toBe("signed_out");
  });

  it("an ended session (API 401) drops the session locally and says so until cleared", async () => {
    const m = await store();
    await m.signInWithGoogle("id-token", "n");
    await m.sessionEnded();
    expect(fake.state.calls).toContain("signOut:local");
    expect(m.getState()).toEqual({ status: "signed_out", ended: true });
    m.clearEnded();
    expect(m.getState()).toEqual({ status: "signed_out", ended: false });
  });

  it("a sign-out supabase-js does by itself (refresh failed) counts as ended", async () => {
    const m = await store();
    await m.signInWithGoogle("id-token", "n");
    fake.state.session = null;
    fake.notify("SIGNED_OUT");
    expect(m.getState()).toEqual({ status: "signed_out", ended: true });
  });

  it("Log out is not 'ended': revoked on Supabase, signed out", async () => {
    const m = await store();
    await m.signInWithGoogle("id-token", "n");
    await m.logOut();
    expect(fake.state.calls).toContain("signOut:global");
    expect(m.getState()).toEqual({ status: "signed_out", ended: false });
  });

  it("a stored session is picked up on load", async () => {
    fake.state.session = { access_token: "stored", user: { email: "a@b.c" } };
    const m = await store();
    expect(m.getState()).toEqual({ status: "signed_in", email: "a@b.c" });
  });
});
