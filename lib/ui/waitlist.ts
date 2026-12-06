/*
 * The waiting list's rules (docs/ui/UPDATES-05.md §5-6, founder 2026-12-06). Pure, so every
 * row is unit-tested (tests/ui-waitlist.test.ts).
 *
 * Layout: 1024 px wide and wider is "PC" (founder 2026-12-06). Below it, the phone layout:
 * at 900 px, large phones held sideways (iPhone Pro Max 932 px, Galaxy Ultra about 915 px)
 * would have got the PC page.
 *
 * GET /api/waitlist, on load:
 *   200 {waitlist_available: true}                  available
 *   no answer while the device is offline           available (it may reconnect before joining)
 *   anything else (false, an error status, not JSON,
 *        no answer while online)                    unavailable: every Waiting List button
 *                                                   and form hidden; the PC page shows Closed
 *
 * POST /api/waitlist (docs/API.md):
 *   200 joined                                      joined
 *   200 already_joined                              already (a success, never an error)
 *   400 invalid_email                               invalid, with the API's own message
 *   503 waitlist_unavailable                        unavailable
 *   no answer (network error)                       offline
 *   anything else (502 failed, 400/413 bad_request,
 *        another status, a body that isn't JSON,
 *        the app's timeout)                         failed
 * Only invalid_email's `error` is ever shown: it is written for the person. Every other
 * `error` (a 502 names the store's own status) stays off the screen.
 */
import type { WaitlistRequest } from "@/lib/api/contract";

export const WIDE_MIN_PX = 1024;
export const WIDE_QUERY = `(min-width: ${WIDE_MIN_PX}px)`;

/** Past this the join counts as failed (not designed; founder-approved plan, 2026-12-06). */
export const JOIN_TIMEOUT_MS = 20_000;

/** The tags the API stores (app/api/waitlist/route.ts KNOWN_SOURCES). */
const SOURCES = ["qr", "web", "stand"] as const;
export type WaitlistSource = (typeof SOURCES)[number];

/** `?source=` from the page address, normalised as the API does; anything else is not sent. */
export function readSource(search: string): WaitlistSource | undefined {
  const raw = new URLSearchParams(search).get("source");
  const tag = raw?.trim().toLowerCase();
  return SOURCES.find((s) => s === tag);
}

export function joinBody(email: string, source: WaitlistSource | undefined): WaitlistRequest {
  return source ? { email, source } : { email };
}

/** What came back: an HTTP answer (body null when it was not JSON), nothing, or the app's timeout. */
export type WaitlistAnswer = { http: number; body: unknown } | "no_answer" | "timeout";

function status(body: unknown): unknown {
  return typeof body === "object" && body !== null ? (body as Record<string, unknown>).status : undefined;
}

/** GET /api/waitlist. `online` is navigator.onLine at the time of a failed request. */
export function readAvailability(answer: WaitlistAnswer, online: boolean): boolean {
  if (answer === "no_answer") return !online;
  if (answer === "timeout") return false;
  const body = answer.body as Record<string, unknown> | null;
  return answer.http === 200 && body?.waitlist_available === true;
}

export type JoinOutcome =
  | { state: "joined" | "already" | "unavailable" | "failed" | "offline" }
  | { state: "invalid"; message: string };

export function readJoinAnswer(answer: WaitlistAnswer): JoinOutcome {
  if (answer === "no_answer") return { state: "offline" };
  if (answer === "timeout") return { state: "failed" };
  const { http, body } = answer;
  const s = status(body);
  if (http === 200 && s === "joined") return { state: "joined" };
  if (http === 200 && s === "already_joined") return { state: "already" };
  if (http === 503 && s === "waitlist_unavailable") return { state: "unavailable" };
  if (http === 400 && s === "invalid_email") {
    const message = (body as Record<string, unknown>).error;
    // The API always sends one; without it there is nothing honest to show but "failed".
    if (typeof message === "string" && message.trim()) return { state: "invalid", message };
  }
  return { state: "failed" };
}
