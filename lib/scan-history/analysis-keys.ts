/*
 * THE TOP-LEVEL KEYS OF A SAVED ANSWER THAT MAY LEAVE THE DATABASE (GET /api/history/<id>).
 * Ported from the old main (tag main-final-2026-10-06). An allow-list, so a field added to the
 * stored answer later is not returned until it is listed here on purpose.
 *
 *   - `run_id` is restated from the row by lib/scan-history/reader.ts, never the stored copy.
 *   - `app_version`, `persistence` and `history` are not returned: `persistence` carries the
 *     private photo's bucket, path and hash; the other two describe the moment of the scan's
 *     write, not the saved answer.
 *
 * Kept in step by the compiler: the check at the bottom fails typecheck and build when
 * `ScanAnalysis` gains a key that is neither listed nor restated/dropped, or when this list
 * names a key it no longer has. Only the TYPE is imported, so no analyzer code reaches the
 * history routes.
 */
import type { ScanAnalysis } from "@/lib/analyze/scan";

export const ANALYSIS_KEYS = [
  "schema_version",
  "analyzed_at",
  "source",
  "status",
  "error",
  "label",
  "input",
  "product",
  "evidence_v3",
  "ingredients",
  "evidence_prior",
  "compatibility",
  "company",
  "literature_warnings",
  "census",
  "queue",
  "caveats",
  "ingredient_label_text",
  "supported_ingredients",
  "basis_legend",
  "meta",
] as const;

type Listed = (typeof ANALYSIS_KEYS)[number];
type RestatedOrDropped = "run_id" | "app_version" | "persistence" | "history";
/** A `ScanAnalysis` key nobody has classified yet. Must be `never`. */
type Unclassified = Exclude<keyof ScanAnalysis, Listed | RestatedOrDropped>;
/** A listed key `ScanAnalysis` does not have. Must be `never`. */
type NotAScanAnalysisKey = Exclude<Listed, keyof ScanAnalysis>;

/** A compile-time assertion only (it fails typecheck when the list and the type drift apart). */
type AnalysisKeysCoverTheType = [Unclassified, NotAScanAnalysisKey] extends [never, never] ? true : never;
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the assignment is the check
const ANALYSIS_KEYS_COVER_THE_TYPE: AnalysisKeysCoverTheType = true;
