/*
 * GET /api/history/<id>: one saved answer, as it was returned then, with a 5-minute private
 * link to its photo. DELETE /api/history/<id>: the scan and its photo, for good. Only the
 * signed-in person's own scans (founder 2026-12-06; docs/API.md "History").
 */
import { NextResponse } from "next/server";

import type { HistoryDeleted, HistoryDetail, ScanResponse } from "@/lib/api/contract";
import { deleteHistoryScan, getHistoryScan } from "@/lib/scan-history/reader";
import { NO_STORE, refuse, signedInUser } from "@/lib/scan-history/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<NextResponse> {
  const who = await signedInUser(request);
  if ("refusal" in who) return who.refusal;
  const { id } = await params;

  const outcome = await getHistoryScan(who.user.id, id);
  if (outcome.status !== "ok") return refuse(outcome.status === "unavailable" ? "history_unavailable" : outcome.status);
  return NextResponse.json<HistoryDetail>(
    { status: "ok", id: outcome.id, created_at: outcome.created_at, scan: outcome.scan as unknown as ScanResponse, photo_url: outcome.photo_url },
    { headers: NO_STORE },
  );
}

export async function DELETE(request: Request, { params }: Context): Promise<NextResponse> {
  const who = await signedInUser(request);
  if ("refusal" in who) return who.refusal;
  const { id } = await params;

  const outcome = await deleteHistoryScan(who.user.id, id);
  if (outcome.status !== "deleted") return refuse(outcome.status === "unavailable" ? "history_unavailable" : outcome.status);
  return NextResponse.json<HistoryDeleted>({ status: "deleted" }, { headers: NO_STORE });
}
