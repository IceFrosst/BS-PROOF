/*
 * What the history routes (app/api/history/) answer when they refuse, and who is asking.
 * docs/API.md "History"; the types are HistoryError in lib/api/contract.ts.
 */
import { NextResponse } from "next/server";

import type { HistoryError } from "@/lib/api/contract";
import { authenticateRequest, supabaseServerConfig, type VerifiedUser } from "@/lib/auth/server-auth";

export const NO_STORE = { "Cache-Control": "no-store" };

const MESSAGES: Record<HistoryError["status"], { http: number; error: string }> = {
  sign_in_required: { http: 401, error: "Sign in with Google to see your scans." },
  not_found: { http: 404, error: "That scan is not in your history." },
  bad_request: { http: 400, error: "That request is not valid." },
  history_unavailable: { http: 503, error: "Your scan history is not available right now. Please try again later." },
  failed: { http: 502, error: "We couldn't reach your scan history. Please try again in a moment." },
};

export function refuse(status: HistoryError["status"]): NextResponse {
  const m = MESSAGES[status];
  return NextResponse.json<HistoryError>({ status, error: m.error }, { status: m.http, headers: NO_STORE });
}

/** The verified person, or the refusal to send. Not configured is checked before any token. */
export async function signedInUser(request: Request): Promise<{ user: VerifiedUser } | { refusal: NextResponse }> {
  if (!supabaseServerConfig()) return { refusal: refuse("history_unavailable") };
  const auth = await authenticateRequest(request);
  if (auth.status === "signed_in") return { user: auth.user };
  return { refusal: refuse(auth.status === "unavailable" ? "history_unavailable" : "sign_in_required") };
}
