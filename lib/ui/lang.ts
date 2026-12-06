/*
 * The interface language (docs/ui/UPDATES-07.md §2, §4; founder-approved plan 2026-12-06).
 *
 * Which language shows, in this order:
 *   1. the person's own choice on this device (the switch, or an earlier ?lang=);
 *   2. ?lang=en|lt|ca in the address, only when nothing is stored yet; it is then stored like a
 *      choice (the QR codes at stands);
 *   3. the browser: the first of its preferred languages whose primary subtag is en, lt or ca
 *      ("es-ES, ca, en" -> ca; "en-US, lt" -> en; "ru, lt" -> lt); not stored, so a changed
 *      browser language still applies until the person chooses;
 *   4. en.
 * Stored in localStorage (sessionStorage where that is blocked), never in a cookie, never sent
 * to the server and never saved to the account; signing in or out does not touch it.
 */
import { readStored, writeStored } from "./storage";

export const LANGS = ["en", "lt", "ca"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_KEY = "bsproof.lang";

/** Never translated (§3): each language's code as shown, and its name in its own language. */
export const LANG_NAMES: Record<Lang, { code: string; name: string }> = {
  en: { code: "EN", name: "English" },
  lt: { code: "LT", name: "Lietuvių" },
  ca: { code: "CA", name: "Català" },
};

/** Dates and times per language (§3): en-GB is the design's "6 Dec 2026, 11:42". */
export const DATE_LOCALE: Record<Lang, string> = { en: "en-GB", lt: "lt", ca: "ca" };

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

/** The first supported language in the browser's list, by primary subtag; else en. */
export function pickFromBrowser(languages: readonly string[] | undefined | null): Lang {
  for (const tag of languages ?? []) {
    const primary = String(tag).trim().split(/[-_]/)[0].toLowerCase();
    if (isLang(primary)) return primary;
  }
  return "en";
}

/** ?lang= from the page address, trimmed and lowercased; anything else is ignored. */
export function langFromQuery(search: string): Lang | null {
  const raw = new URLSearchParams(search).get("lang")?.trim().toLowerCase();
  return isLang(raw) ? raw : null;
}

/** The language for this page load, by the order above. Stores a ?lang= when nothing was stored. */
export function initialLang(): Lang {
  const stored = readStored(LANG_KEY);
  if (isLang(stored)) return stored;
  const fromQuery = langFromQuery(window.location.search);
  if (fromQuery) {
    writeStored(LANG_KEY, fromQuery);
    return fromQuery;
  }
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  return pickFromBrowser(list);
}

/* ------------------------------------------------ the store (useSyncExternalStore) */

let current: Lang | null = null;
const listeners = new Set<() => void>();

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLang(): Lang {
  if (!current) current = initialLang();
  return current;
}

/** On the server and while hydrating: English, as the page was built. */
export function getServerLang(): Lang {
  return "en";
}

/** The person chose a language: shown at once and remembered on this device. */
export function chooseLang(lang: Lang): void {
  writeStored(LANG_KEY, lang);
  if (current === lang) return;
  current = lang;
  listeners.forEach((l) => l());
}

/** Tests only: forget the language of this page load. */
export function resetLang(): void {
  current = null;
}
