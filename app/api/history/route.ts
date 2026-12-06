/*
 * GET /api/history?before=<created_at>: a signed-in person's own scans, newest first, 20 a page
 * (founder 2026-12-06; docs/API.md "History"). Who is asking comes from the verified Supabase
 * token only (lib/auth/server-auth.ts); lib/scan-history/reader.ts filters on that id.
 */
import { NextResponse } from "next/server";

import type { HistoryList } from "@/lib/api/contract";
import { listHistory } from "@/lib/scan-history/reader";
import { NO_STORE, refuse, signedInUser } from "@/lib/scan-history/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** `before` is a timestamp a previous page gave; anything else is refused, never passed on. */
function readBefore(raw: string | null): string | null | undefined {
  if (raw === null || raw === "") return null;
  if (raw.length > 64 || !/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(raw) || Number.isNaN(Date.parse(raw))) return undefined;
  return raw;
}

export async function GET(request: Request): Promise<NextResponse> {
  const who = await signedInUser(request);
  if ("refusal" in who) return who.refusal;
  const before = readBefore(new URL(request.url).searchParams.get("before"));
  if (before === undefined) return refuse("bad_request");

  const outcome = await listHistory(who.user.id, before);
  if (outcome.status === "unavailable") return refuse("history_unavailable");
  if (outcome.status === "failed") return refuse("failed");
  return NextResponse.json<HistoryList>({ status: "ok", scans: outcome.scans, next: outcome.next }, { headers: NO_STORE });
}
