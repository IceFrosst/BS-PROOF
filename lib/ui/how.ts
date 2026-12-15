/*
 * Data shown on the How it works screen (docs/ui/UPDATES-04.md §3); its words are in
 * lib/ui/strings/en.ts. Both are copies of facts that live elsewhere, so tests/ui-how.test.ts
 * fails when they drift:
 * - HOW_GRID must equal the signed letter matrix (vocab/v3/rules.json `matrix`);
 * - GRADED_TODAY must equal the ingredients GET /api/graded lists (lib/analyze/graded.ts).
 */

export const CERTAINTY_ROWS = ["high", "moderate", "low", "very_low"] as const;
export const SIZE_COLUMNS = ["large", "small", "trivial", "null", "uncertain"] as const;

export type CertaintyRow = (typeof CERTAINTY_ROWS)[number];
export type SizeColumn = (typeof SIZE_COLUMNS)[number];

/** The letter for each certainty x size of effect (rules.json `matrix`, signed 2026-11-09). */
export const HOW_GRID: Record<CertaintyRow, Record<SizeColumn, string>> = {
  high: { large: "A", small: "B", trivial: "D", null: "F", uncertain: "?" },
  moderate: { large: "A", small: "C", trivial: "D", null: "F", uncertain: "?" },
  low: { large: "C", small: "D", trivial: "D", null: "D", uncertain: "?" },
  very_low: { large: "?", small: "?", trivial: "?", null: "?", uncertain: "?" },
};

/** The ingredients named in "Only creatine, vitamin D, vitamin C and omega-3 are graded today" (strings.how.limits). */
export const GRADED_TODAY = ["creatine", "vitamin_d", "vitamin_c", "omega_3"] as const;
