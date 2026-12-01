/*
 * GET /api/graded: the supplements and forms the List screen may offer, i.e. those with
 * at least one v3 draft grade in the committed export (lib/analyze/graded.ts,
 * docs/API.md, docs/ui/UPDATES-01.md §2). Derived on every request from data/v3/grades/,
 * so newly committed grades appear without a code change. An empty list is a valid 200.
 */
import { NextResponse } from "next/server";

import { gradedCatalog } from "@/lib/analyze/graded";
import type { GradedCatalog } from "@/lib/api/contract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json<GradedCatalog>(
    { grading_status: "v3_draft", ingredients: gradedCatalog() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
