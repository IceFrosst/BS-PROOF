/*
 * Which screen an answer of POST /api/scan shows (docs/ui/UPDATES-03.md §3, founder
 * 2026-12-02). Pure, so every row of the table is unit-tested (tests/ui-scan-answer.test.ts).
 *
 *   200 graded_draft / not_graded / ingredient_not_supported   Grades
 *   200 not_a_supplement_label                                 not a label      (photo only)
 *   200 label_unreadable                                       unreadable       (photo only)
 *   415, 413 for a photo (whatever its body: Vercel's own
 *        4.5 MB limit answers 413 FUNCTION_PAYLOAD_TOO_LARGE
 *        in plain text)                                        photo rejected
 *   503 analyzer_unavailable for a photo                       scanning paused
 *   503 sign_in_unavailable for a photo (sign-in can't be
 *        checked; founder 2026-12-06)                          scanning paused
 *   401 sign_in_required for a photo (signed out, or the
 *        session ended): not a screen, AppShell keeps the
 *        photo and opens the sign-in prompt                    signIn
 *   no answer (network error, the app's timeout)               offline
 *   anything else, including a typed scan's 503 (the kill
 *        switch blocks typed scans too, so "use the list"
 *        would be false), 500 analyzer_failed, 4xx, 502/504
 *        from the platform, a body that isn't JSON             generic
 *
 * A typed scan never shows a label or photo screen. Note: `label_unreadable` is also the
 * answer when the label model call itself fails; telling the two apart needs a backend
 * change (logged for the backend redesign, docs/history/project-log.md 2026-12-02).
 */
import type { ScanResponse } from "@/lib/api/contract";

export type ScanOrigin = "photo" | "typed";
export type ErrorKind = "notALabel" | "unreadable" | "rejected" | "paused" | "offline" | "generic";
export type ScanOutcome = { ok: true; result: ScanResponse } | { ok: false; error: ErrorKind } | { ok: false; signIn: true };

/** What came back: an HTTP answer (body null when it was not JSON), or nothing at all. */
export type ScanAnswer = { http: number; body: unknown } | "no_answer";

const SHOWN: ReadonlySet<string> = new Set(["graded_draft", "not_graded", "ingredient_not_supported"]);

export function readScanAnswer(answer: ScanAnswer, origin: ScanOrigin): ScanOutcome {
  if (answer === "no_answer") return { ok: false, error: "offline" };
  const { http, body } = answer;
  const status = body && typeof body === "object" ? (body as { status?: unknown }).status : undefined;
  const photo = origin === "photo";
  if (http === 200) {
    const result = body as ScanResponse;
    if (typeof status === "string" && SHOWN.has(status) && Array.isArray(result.ingredients) && result.ingredients.length) {
      return { ok: true, result };
    }
    if (photo && status === "not_a_supplement_label") return { ok: false, error: "notALabel" };
    if (photo && status === "label_unreadable") return { ok: false, error: "unreadable" };
    return { ok: false, error: "generic" };
  }
  if (photo && (http === 413 || http === 415)) return { ok: false, error: "rejected" };
  if (photo && http === 503 && (status === "analyzer_unavailable" || status === "sign_in_unavailable")) return { ok: false, error: "paused" };
  if (photo && http === 401 && status === "sign_in_required") return { ok: false, signIn: true };
  return { ok: false, error: "generic" };
}

/* The buttons of each error screen (UPDATES-03 §3 "Behavior of the buttons"). */
export type ErrorAction = "retry" | "scan" | "list";
export interface ErrorButton {
  action: ErrorAction;
  label: "tryAgain" | "toList" | "toScan";
}

export const ERROR_BUTTONS: Record<ErrorKind, { primary: ErrorButton; secondary: ErrorButton | null }> = {
  // A label or photo problem: take another photo.
  notALabel: { primary: { action: "scan", label: "tryAgain" }, secondary: { action: "list", label: "toList" } },
  unreadable: { primary: { action: "scan", label: "tryAgain" }, secondary: { action: "list", label: "toList" } },
  rejected: { primary: { action: "scan", label: "tryAgain" }, secondary: { action: "list", label: "toList" } },
  // Not the photo's fault: send the same request again.
  paused: { primary: { action: "list", label: "toList" }, secondary: { action: "retry", label: "tryAgain" } },
  offline: { primary: { action: "retry", label: "tryAgain" }, secondary: null },
  generic: { primary: { action: "retry", label: "tryAgain" }, secondary: { action: "scan", label: "toScan" } },
};
