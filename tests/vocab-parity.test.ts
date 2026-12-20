/*
 * The dose conversion the scan runs (lib/analyze/vocab.ts elementalDoseRangeMg), pinned to
 * goldens the Python original computed (pipeline/vocab.py elemental_dose_range_mg, retired
 * with the v2 pipeline on 2026-12-20, tag pre-cleanup-2026-12-20). The TypeScript is now
 * the only implementation; the goldens keep it from drifting.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { elementalDoseRangeMg } from "@/lib/analyze/vocab";

type Case = { args: unknown[]; expect: unknown };
const golden = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "tests", "golden_vocab_parity.json"), "utf8"),
) as { elemental: Case[] };

describe("elemental dose conversion parity", () => {
  it.each(golden.elemental.map((c, i) => [i, c] as const))("case %i", (_i, c) => {
    const [ingredient, form, dose] = c.args as [string, string, number | null];
    expect(elementalDoseRangeMg(ingredient, form, dose)).toEqual(c.expect);
  });
});
