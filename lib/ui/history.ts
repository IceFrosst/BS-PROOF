/*
 * The History panel and the past-scan screen (docs/ui/UPDATES-06.md §4-6, founder 2026-12-06):
 * dates in local time, each entry's second line, which answer shows which state, and when the
 * "isn't in your History" note shows. Pure, so it is unit-tested (tests/ui-history.test.ts).
 */
import type { HistoryItem, ScanResponse } from "@/lib/api/contract";
import { strings } from "@/lib/ui/strings";

// Fixed English short months, as the design writes them ("6 Dec 2026"); Intl's en-GB says "Sept".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "6 Dec 2026", local time; "" for a date that does not parse. */
export function dateOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "6 Dec 2026, 11:42", local time, 24-hour. */
export function dateAndTime(iso: string): string {
  const day = dateOnly(iso);
  if (!day) return "";
  const d = new Date(iso);
  return `${day}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** The ingredient names, in order, each once (founder 2026-12-06: names, not forms). */
export function ingredientNames(ingredients: ReadonlyArray<{ ingredient_label: string }> | undefined): string {
  const seen: string[] = [];
  for (const i of ingredients ?? []) if (i.ingredient_label && !seen.includes(i.ingredient_label)) seen.push(i.ingredient_label);
  return seen.join(", ");
}

export function kindLabel(source: "photo" | "manual"): string {
  return source === "photo" ? strings.history.photoScan : strings.history.listSearch;
}

/** "Photo scan · Creatine, Vitamin D" / "List search · Vitamin D". */
export function entryLine(item: Pick<HistoryItem, "source" | "ingredients">): string {
  const names = ingredientNames(item.ingredients);
  return names ? `${kindLabel(item.source)} · ${names}` : kindLabel(item.source);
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
