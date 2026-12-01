/*
 * THE API CONTRACT: every request and response body of the backend routes, as types.
 * Types only, no logic. They are the single source of truth: `npm run api:schemas`
 * generates schemas/api/<Type>.json from them, tests/api-contract.test.ts checks the real
 * route output against those schemas and against the committed examples in
 * docs/api/examples/, and docs/API.md explains them in plain words (founder 2026-11-30:
 * the frontend is rebuilt against this contract).
 *
 * Changing a type here (or one it reaches, e.g. ScanAnalysis) is a contract change:
 * regenerate the schemas and examples and update docs/API.md in the same commit.
 * Removing or renaming a field also bumps SCAN_SCHEMA_VERSION.
 */
import type { CatalogIngredient } from "@/lib/analyze/catalog";
import type { ManualDoseUnit } from "@/lib/analyze/manual-dose";
import type { GradedIngredient } from "@/lib/analyze/graded";
import type { BASIS_LEGEND, ScanAnalysis } from "@/lib/analyze/scan";

/* ---------------------------------------------------------------- /api/scan */

/**
 * POST /api/scan with `content-type: application/json`: a typed product.
 * @public (a contract type: read by name by scripts/api_schemas.mjs)
 */
export interface ManualScanRequest {
  source: "manual";
  /** A catalog ingredient id (GET /api/scan `catalog[].id`). */
  ingredient: string;
  /** One of that ingredient's form ids (`catalog[].forms[].id`); required. */
  form: string;
  /** Per serving; IU is refused. Omit or null when not known. */
  dose?: { value: number; unit: ManualDoseUnit } | null;
  /** Whole servings per day; omit or null when not known. */
  servings_per_day?: number | null;
}

/**
 * POST /api/scan answered 200 (or 500 `analyzer_failed`): the analysis, plus the
 * history fields the route adds (`run_id`, `app_version`, `persistence`).
 * The photo body is multipart with one `image` field (PNG, JPEG, WebP or GIF, ≤ 12 MB).
 */
export type ScanResponse = ScanAnalysis;

/** GET /api/scan: what this deployment can answer, and the catalog for a typed entry. */
export interface ScanCapabilities {
  analyzer_available: boolean;
  manual_available: boolean;
  grading_active: boolean;
  grading_status: "v3_draft";
  sections: Array<"label" | "evidence_prior" | "compatibility" | "company" | "literature_warnings">;
  basis_legend: typeof BASIS_LEGEND;
  catalog: CatalogIngredient[];
  manual_input: {
    body: { source: "manual"; ingredient: string; form: string; dose: { value: number; unit: ManualDoseUnit }; servings_per_day: number };
    dose_units: readonly ManualDoseUnit[];
    note: string;
  };
}

/**
 * Every refusal of POST /api/scan that is not an analysis. HTTP status by `status`:
 * bad_request 400 (or 413 for an oversize image, 415 for an unsupported image type),
 * payload_too_large 413, manual_input_invalid 400, analyzer_unavailable 503,
 * scan_history_required_unavailable 503, scan_history_required_failed 500.
 */
export interface ScanError {
  status:
    | "bad_request"
    | "payload_too_large"
    | "manual_input_invalid"
    | "analyzer_unavailable"
    | "scan_history_required_unavailable"
    | "scan_history_required_failed";
  /** A sentence a person can read. */
  error: string;
  /** Present on refusals of a typed entry. */
  source?: "manual";
  /** scan_history_required_failed only. */
  run_id?: string;
  persistence?: ScanAnalysis["persistence"];
}

/* ------------------------------------------------------------- /api/graded */

/**
 * GET /api/graded: what the List screen may offer. Only ingredients and forms with at
 * least one draft grade (a letter, or "?" with a partial rating) in the committed v3
 * export; never a form flagged `unspecified`. Labels are the GET /api/scan catalog's.
 * An empty `ingredients` is a valid answer.
 */
export interface GradedCatalog {
  grading_status: "v3_draft";
  ingredients: GradedIngredient[];
}

/* ---------------------------------------------------------- /api/scan/claim */

/**
 * POST /api/scan/claim, with header `Authorization: Bearer <Supabase access token>`.
 * @public (a contract type: read by name by scripts/api_schemas.mjs)
 */
export interface ClaimRequest {
  run_id: string;
}

/** 200 claimed; 400 bad_request; 401 unauthorized; 404 not_found; 503 unavailable; 502 failed. */
export interface ClaimResponse {
  status: "claimed" | "bad_request" | "unauthorized" | "not_found" | "unavailable" | "failed";
  error?: string;
}

/* ------------------------------------------------------------ /api/waitlist */

/**
 * POST /api/waitlist. `source` is a tag (qr, web, stand); anything else is stored as null.
 * @public (a contract type: read by name by scripts/api_schemas.mjs)
 */
export interface WaitlistRequest {
  email: string;
  source?: string;
}

/** 200 joined / already_joined; 400 bad_request / invalid_email; 413 bad_request; 503 waitlist_unavailable; 502 failed. */
export interface WaitlistResponse {
  status: "joined" | "already_joined" | "bad_request" | "invalid_email" | "waitlist_unavailable" | "failed";
  error?: string;
}

/** GET /api/waitlist. */
export interface WaitlistCapabilities {
  waitlist_available: boolean;
}
