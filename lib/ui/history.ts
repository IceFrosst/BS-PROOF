/*
 * The History panel and the past-scan screen (docs/ui/UPDATES-06.md §4-6, founder 2026-12-06):
 * dates in local time, each entry's second line, which answer shows which state, and when the
 * "isn't in your History" note shows. Pure, so it is unit-tested (tests/ui-account.test.ts).
 *
 * Dates follow the interface language (UPDATES-07 §3): English as the design writes it
 * ("6 Dec 2026, 11:42"), Lithuanian and Catalan in their standard short forms from the browser
 * ("2026-12-06 11:42", "6 de des. del 2026, 11:42"). Local time, 24-hour.
 */
import type { HistoryItem, ScanResponse } from "@/lib/api/contract";
import { DATE_LOCALE, type Lang } from "@/lib/ui/lang";
import type { Strings } from "@/lib/ui/strings";

// Fixed English short months, as the design writes them ("6 Dec 2026"); Intl's en-GB says "Sept".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DAY = { day: "numeric", month: "short", year: "numeric" } as const;
const TIME = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;

function parse(iso: string): Date | null {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "6 Dec 2026" in English; "" for a date that does not parse. */
export function dateOnly(iso: string, lang: Lang): string {
  const d = parse(iso);
  if (!d) return "";
  if (lang === "en") return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], DAY).format(d);
}

/** "6 Dec 2026, 11:42" in English. */
export function dateAndTime(iso: string, lang: Lang): string {
  const d = parse(iso);
  if (!d) return "";
  if (lang === "en") return `${dateOnly(iso, lang)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], { ...DAY, ...TIME }).format(d);
}

/** The ingredient names, in order, each once (founder 2026-12-06: names, not forms). */
export function ingredientNames(ingredients: ReadonlyArray<{ ingredient_label: string }> | undefined): string {
  const seen: string[] = [];
  for (const i of ingredients ?? []) if (i.ingredient_label && !seen.includes(i.ingredient_label)) seen.push(i.ingredient_label);
  return seen.join(", ");
}

export function kindLabel(source: "photo" | "manual", s: Strings): string {
  return source === "photo" ? s.history.photoScan : s.history.listSearch;
}

/** "Photo scan · Creatine, Vitamin D" / "List search · Vitamin D". */
export function entryLine(item: Pick<HistoryItem, "source" | "ingredients">, s: Strings): string {
  const names = ingredientNames(item.ingredients);
  return names ? `${kindLabel(item.source, s)} · ${names}` : kindLabel(item.source, s);
}

/** What an answer of the History routes means for the screen. */
export type HistoryFailure = "session_ended" | "not_found" | "failed";

export function historyFailure(http: number | null): HistoryFailure {
  if (http === 401) return "session_ended";
  if (http === 404) return "not_found";
  return "failed";
}

/**
 * The "This scan isn't in your History" note (UPDATES-06 §6): only for a person who was signed
 * in when the scan was sent, and only when the answer says it was not saved for a reason other
 * than being signed out.
 */
export function showNotSaved(result: ScanResponse, signedInWhenSent: boolean): boolean {
  if (!signedInWhenSent) return false;
  const h = result.history;
  return Boolean(h && h.saved === false && h.reason !== "signed_out");
}
