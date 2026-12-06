/*
 * A SIGNED-IN PERSON'S OWN HISTORY (founder 2026-12-06): list, open, delete. Used only by
 * app/api/history/. Ported from the old main's lib/scan-history/reader.ts (tag
 * main-final-2026-10-06), with the delete and the photo link added.
 *
 * THE BOUNDARY. The service role key bypasses row level security, so the filter in each query
 * IS the access control: every query carries `user_id = <the id Supabase Auth verified>` and
 * `history_contract is not null`, and every returned row is re-checked against that id. The
 * caller supplies no owner. Another person's scan, a scan with no owner, a scan the old app
 * wrote (no history_contract) and a missing scan are all the same `not_found`.
 *
 * WHAT NEVER LEAVES. Only listed columns are selected: never the request body, `user_email`,
 * `image_bucket`, `image_path` or `image_sha256`. A saved answer is rebuilt through the
 * allow-list in analysis-keys.ts. A photo leaves only as a signed link valid for
 * PHOTO_LINK_SECONDS, minted for its owner.
 *
 * NEVER RE-RUNS ANYTHING: a saved answer is read back as it was; no model, no grading.
 * Never throws: every failure is a reported outcome, without provider text or a secret.
 */
import type { HistoryItem } from "@/lib/api/contract";
import { isRecord, isUuid, readBoundedText, supabaseServerConfig, type SupabaseServerConfig } from "@/lib/auth/server-auth";
import { ANALYSIS_KEYS } from "@/lib/scan-history/analysis-keys";
import { SCAN_IMAGES_BUCKET } from "@/lib/scan-history/store";

const TABLE = "scan_runs";
const STORE_TIMEOUT_MS = 10_000;
/** One page of the list (founder-approved plan 2026-12-06, docs/DECISIONS.md). */
export const HISTORY_PAGE_SIZE = 20;
/** How long a photo link works (founder-approved plan 2026-12-06, docs/DECISIONS.md). */
export const PHOTO_LINK_SECONDS = 300;
const MAX_LIST_BYTES = 512 * 1024;
/** A saved answer is tens of KiB; this is a wall, not an expectation. */
const MAX_DETAIL_BYTES = 2 * 1024 * 1024;
const MAX_NAME = 120;
const INGREDIENT_STATUSES = new Set(["graded_draft", "not_graded", "ingredient_not_supported"]);

export type ListOutcome = { status: "ok"; scans: HistoryItem[]; next: string | null } | { status: "unavailable" } | { status: "failed" };
export type DetailOutcome =
  | { status: "ok"; id: string; created_at: string; scan: Record<string, unknown>; photo_url: string | null }
  | { status: "not_found" }
  | { status: "unavailable" }
  | { status: "failed" };
export type DeleteOutcome = { status: "deleted" } | { status: "not_found" } | { status: "unavailable" } | { status: "failed" };

/** A short, single-line name, or null. Control characters never pass. */
function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return name ? name.slice(0, MAX_NAME) : null;
}

function serviceHeaders(cfg: SupabaseServerConfig): Record<string, string> {
  return { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` };
}

async function drop(res: Response): Promise<void> {
  try {
    await res.body?.cancel();
  } catch {
    /* nothing more to do */
  }
}

/** One owner-filtered PostgREST GET. */
async function fetchRows(cfg: SupabaseServerConfig, query: URLSearchParams, maxBytes: number, fetchFn: typeof fetch): Promise<unknown[] | null> {
  try {
    const res = await fetchFn(`${cfg.url}/rest/v1/${TABLE}?${query.toString()}`, {
      method: "GET",
      headers: { ...serviceHeaders(cfg), Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
    });
    if (!res.ok) {
      await drop(res);
      return null;
    }
    const text = await readBoundedText(res, maxBytes);
    if (text === null) return null;
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** The filters every query carries: this owner, and rows this app put in History. */
function ownerFilter(owner: string): Record<string, string> {
  return { user_id: `eq.${owner}`, history_contract: "not.is.null" };
}

function ownedBy(row: Record<string, unknown>, owner: string): boolean {
  return typeof row.user_id === "string" && row.user_id.toLowerCase() === owner;
}

function summarise(ingredients: unknown): HistoryItem["ingredients"] {
  if (!Array.isArray(ingredients)) return [];
  const out: HistoryItem["ingredients"] = [];
  for (const i of ingredients) {
    if (!isRecord(i)) continue;
    const label = cleanName(i.ingredient_label);
    if (!label || typeof i.status !== "string" || !INGREDIENT_STATUSES.has(i.status)) continue;
    out.push({ ingredient_label: label, form_label: cleanName(i.form_label), status: i.status as HistoryItem["ingredients"][number]["status"] });
  }
  return out;
}

/**
 * The owner's scans, newest first, one page. `before` (a created_at from the previous page's
 * `next`) must already be validated by the route. `userId` MUST be the verified id.
 */
export async function listHistory(userId: string, before: string | null, fetchFn: typeof fetch = fetch): Promise<ListOutcome> {
  const cfg = supabaseServerConfig();
  if (!cfg) return { status: "unavailable" };
  if (!isUuid(userId)) return { status: "failed" };
  const owner = userId.toLowerCase();

  const query = new URLSearchParams({
    // `analysis->ingredients` comes back keyed `ingredients`. `user_id` is selected only to
    // re-check ownership; it is never returned.
    select: "id,user_id,created_at,source,image_status,analysis->ingredients",
    ...ownerFilter(owner),
    order: "created_at.desc,id.desc",
    // One more than a page, to know whether there is a next one.
    limit: String(HISTORY_PAGE_SIZE + 1),
  });
  if (before) query.append("created_at", `lt.${before}`);
  const rows = await fetchRows(cfg, query, MAX_LIST_BYTES, fetchFn);
  if (!rows) return { status: "failed" };

  const scans: HistoryItem[] = [];
  for (const raw of rows.slice(0, HISTORY_PAGE_SIZE)) {
    if (!isRecord(raw) || !ownedBy(raw, owner)) continue;
    if (!isUuid(raw.id) || typeof raw.created_at !== "string") continue;
    if (raw.source !== "photo" && raw.source !== "manual") continue;
    scans.push({
      id: raw.id.toLowerCase(),
      created_at: raw.created_at,
      source: raw.source,
      has_photo: raw.image_status === "stored",
      ingredients: summarise(raw.ingredients),
    });
  }
  const last = rows[HISTORY_PAGE_SIZE - 1];
  const next = rows.length > HISTORY_PAGE_SIZE && isRecord(last) && typeof last.created_at === "string" ? last.created_at : null;
  return { status: "ok", scans, next };
}

/** The path the store writes (`<run id>/original.<ext>`), and nothing else, may be signed or deleted. */
function photoPath(row: Record<string, unknown>, id: string): string | null {
  if (row.image_status !== "stored" || row.image_bucket !== SCAN_IMAGES_BUCKET || typeof row.image_path !== "string") return null;
  return new RegExp(`^${id}/original\\.(png|jpg|webp|gif)$`).test(row.image_path) ? row.image_path : null;
}

async function signPhoto(cfg: SupabaseServerConfig, path: string, fetchFn: typeof fetch): Promise<string | null> {
  try {
    const res = await fetchFn(`${cfg.url}/storage/v1/object/sign/${SCAN_IMAGES_BUCKET}/${path}`, {
      method: "POST",
      headers: { ...serviceHeaders(cfg), "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: PHOTO_LINK_SECONDS }),
      signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
    });
    if (!res.ok) {
      await drop(res);
      return null;
    }
    const body = (await res.json()) as { signedURL?: unknown };
    // Supabase answers a path relative to /storage/v1.
    if (typeof body.signedURL !== "string" || !body.signedURL.startsWith("/object/sign/")) return null;
    return `${cfg.url}/storage/v1${body.signedURL}`;
  } catch {
    return null;
  }
}

/** One owned row, with the columns a detail or a delete needs. */
async function ownedRow(cfg: SupabaseServerConfig, owner: string, id: string, select: string, fetchFn: typeof fetch) {
  const query = new URLSearchParams({ select: `id,user_id,${select}`, id: `eq.${id}`, ...ownerFilter(owner), limit: "1" });
  const rows = await fetchRows(cfg, query, MAX_DETAIL_BYTES, fetchFn);
  if (!rows) return { status: "failed" as const };
  const row = rows[0];
  if (!isRecord(row) || !ownedBy(row, owner) || typeof row.id !== "string" || row.id.toLowerCase() !== id) return { status: "not_found" as const };
  return { status: "ok" as const, row };
}

/** One saved answer, only if it is `userId`'s. A failed photo link leaves `photo_url` null. */
export async function getHistoryScan(userId: string, scanId: string, fetchFn: typeof fetch = fetch): Promise<DetailOutcome> {
  const cfg = supabaseServerConfig();
  if (!cfg) return { status: "unavailable" };
  if (!isUuid(userId)) return { status: "failed" };
  if (!isUuid(scanId)) return { status: "not_found" };
  const owner = userId.toLowerCase();
  const id = scanId.toLowerCase();

  const found = await ownedRow(cfg, owner, id, "created_at,analysis,image_status,image_bucket,image_path", fetchFn);
  if (found.status !== "ok") return found;
  const { row } = found;
  const saved = row.analysis;
  if (!isRecord(saved) || typeof saved.schema_version !== "string" || typeof saved.status !== "string" || typeof row.created_at !== "string") {
    return { status: "failed" };
  }

  // Rebuilt through the allow-list (own keys only), with run_id restated from the row.
  const scan: Record<string, unknown> = {};
  for (const key of ANALYSIS_KEYS) {
    if (Object.prototype.hasOwnProperty.call(saved, key)) scan[key] = saved[key];
  }
  scan.run_id = id;

  const path = photoPath(row, id);
  const photo_url = path ? await signPhoto(cfg, path, fetchFn) : null;
  return { status: "ok", id, created_at: row.created_at, scan, photo_url };
}

/**
 * Deletes one of `userId`'s scans for good: the photo first, then the row. If the photo cannot
 * be deleted the row stays, so the person can try again and no photo is left without its row.
 */
export async function deleteHistoryScan(userId: string, scanId: string, fetchFn: typeof fetch = fetch): Promise<DeleteOutcome> {
  const cfg = supabaseServerConfig();
  if (!cfg) return { status: "unavailable" };
  if (!isUuid(userId)) return { status: "failed" };
  if (!isUuid(scanId)) return { status: "not_found" };
  const owner = userId.toLowerCase();
  const id = scanId.toLowerCase();

  const found = await ownedRow(cfg, owner, id, "image_status,image_bucket,image_path", fetchFn);
  if (found.status !== "ok") return found;

  const path = photoPath(found.row, id);
  if (path) {
    try {
      const res = await fetchFn(`${cfg.url}/storage/v1/object/${SCAN_IMAGES_BUCKET}/${path}`, {
        method: "DELETE",
        headers: serviceHeaders(cfg),
        signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
      });
      await drop(res);
      // Already gone (404) is fine: the goal is that it does not exist.
      if (!res.ok && res.status !== 404) return { status: "failed" };
    } catch {
      return { status: "failed" };
    }
  }

  try {
    const query = new URLSearchParams({ id: `eq.${id}`, ...ownerFilter(owner) });
    const res = await fetchFn(`${cfg.url}/rest/v1/${TABLE}?${query.toString()}`, {
      method: "DELETE",
      headers: { ...serviceHeaders(cfg), Prefer: "return=representation", Accept: "application/json" },
      signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
    });
    if (!res.ok) {
      await drop(res);
      return { status: "failed" };
    }
    const text = await readBoundedText(res, MAX_DETAIL_BYTES);
    const rows: unknown = text ? JSON.parse(text) : [];
    // Deleted by another request in between: it is gone either way.
    return Array.isArray(rows) && rows.length === 0 ? { status: "not_found" } : { status: "deleted" };
  } catch {
    return { status: "failed" };
  }
}
