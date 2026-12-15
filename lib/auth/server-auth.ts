/*
 * WHO IS CALLING, as proven by SUPABASE AUTH, never by anything the caller says about itself.
 * Used by POST /api/scan (the photo sign-in gate, and the owner of a saved scan) and by the
 * history routes (app/api/history/). Founder 2026-12-06: only a photo scan needs a Google
 * sign-in; the List stays open; history is personal. Ported from the old main's
 * lib/auth/server-auth.ts (tag main-final-2026-10-06), trimmed.
 *
 * Server-only: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (no NEXT_PUBLIC_ prefix, so Next.js
 * never puts them in a browser bundle), plain fetch, the same shape as lib/waitlist/store.ts.
 *
 * The rules:
 *   1. A bearer token is never decoded locally and trusted. Only Supabase Auth answering
 *      GET {SUPABASE_URL}/auth/v1/user for it makes it mean anything; a forged, expired,
 *      revoked or deleted-user token all fail there and look identical.
 *   2. The caller never supplies a user id or an email: both come from that answer only.
 *   3. "Signed in with Google" is read from the server-controlled parts of the answer
 *      (`identities[].provider`, `app_metadata`), never from `user_metadata`, which the user
 *      can edit.
 *   4. Every failure is generic: no Supabase body, key, URL or exception text reaches a caller.
 *   5. An Auth outage, a timeout or missing configuration is not a bad token: it is
 *      `unavailable`, so a client does not throw away a good session because Supabase blinked.
 *   6. No network call without a token, and the routes call this before reading a body, so an
 *      unauthenticated caller can never make the server buffer a photo or spend a model call.
 *
 * Never throws.
 */

const AUTH_TIMEOUT_MS = 8_000;
/** A Supabase user object is a few KiB; this is a wall, not an expectation. */
const MAX_AUTH_RESPONSE_BYTES = 64 * 1024;
/** Supabase access tokens are JWTs well under 4 KiB; anything near this is hostile. */
const MAX_TOKEN_LENGTH = 8 * 1024;
const MAX_EMAIL_LENGTH = 320;

export interface SupabaseServerConfig {
  url: string;
  serviceKey: string;
}

/** Server-only Supabase configuration, or null when this deployment has none. */
export function supabaseServerConfig(): SupabaseServerConfig | null {
  const url = (process.env.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!url || !key) return null;
  return { url, serviceKey: key };
}

/** The five values sign-in needs: the server's two and the browser build's three. */
const SIGN_IN_VARS = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_GOOGLE_CLIENT_ID",
] as const;

/**
 * Does a photo scan need a verified Google sign-in? (SCAN_REQUIRE_SIGN_IN, founder 2026-12-06,
 * amended 2026-12-15.) Switched off (`0`, `false`, `no`, `off`): never. Unset or anything else:
 * yes, EXCEPT on a deployment where sign-in is not set up at all (none of the five values in
 * SIGN_IN_VARS), where photo scans stay open as they were before sign-in existed, and the app
 * shows no sign-in. Founder 2026-12-15: main could then be merged before the accounts exist.
 * A deployment with ANY of the five set meant to have sign-in, so it stays on and a missing or
 * unreachable piece fails closed (503 sign_in_unavailable), never towards anonymous photo scans.
 */
export function photoSignInRequired(): boolean {
  const raw = (process.env.SCAN_REQUIRE_SIGN_IN ?? "").trim().toLowerCase();
  if (raw === "0" || raw === "false" || raw === "no" || raw === "off") return false;
  if (raw) return true;
  return SIGN_IN_VARS.some((name) => (process.env[name] ?? "").trim() !== "");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Strict RFC-4122 UUID check (no braces, no whitespace, no URN prefix). */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export interface VerifiedUser {
  /** auth.users.id, from Supabase's own answer, lowercased. */
  id: string;
  email: string | null;
}

type BearerExtraction = { kind: "none" } | { kind: "invalid" } | { kind: "token"; token: string };

/**
 * `Authorization: Bearer <token>`. Absent or blank is `none`; present but malformed is
 * `invalid` (never mistaken for "no credential"). The token is limited to the characters a JWT
 * can contain, which also keeps it safe to forward as a header value.
 */
function extractBearerToken(request: Request): BearerExtraction {
  const header = request.headers.get("authorization");
  if (header === null || header.trim() === "") return { kind: "none" };
  const match = /^Bearer +([A-Za-z0-9\-._~+/]+=*)$/i.exec(header.trim());
  if (!match || match[1].length > MAX_TOKEN_LENGTH) return { kind: "invalid" };
  return { kind: "token", token: match[1] };
}

/** At most `maxBytes` of a response body; null when larger or unreadable. */
export async function readBoundedText(res: Response, maxBytes: number): Promise<string | null> {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    try {
      await res.body?.cancel();
    } catch {
      /* nothing more to do */
    }
    return null;
  }
  try {
    const body = res.body;
    if (!body) {
      const text = await res.text();
      return Buffer.byteLength(text, "utf8") > maxBytes ? null : text;
    }
    const reader = body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
  } catch {
    return null;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasGoogleIdentity(user: Record<string, unknown>): boolean {
  if (Array.isArray(user.identities) && user.identities.some((i) => isRecord(i) && i.provider === "google")) return true;
  const app = user.app_metadata;
  if (isRecord(app)) {
    if (app.provider === "google") return true;
    if (Array.isArray(app.providers) && app.providers.includes("google")) return true;
  }
  return false;
}

function safeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  if (!email || email.length > MAX_EMAIL_LENGTH || /[\u0000-\u001f\u007f]/.test(email)) return null;
  return email;
}

type AuthFailure = "unauthorized" | "unavailable";
type VerifyResult = { ok: true; user: VerifiedUser } | { ok: false; failure: AuthFailure };

/**
 * Who a token belongs to. `unauthorized`: Supabase rejected it, or the user has no Google
 * identity (Google is the only sign-in). `unavailable`: no Supabase configured, or no usable
 * answer (timeout, network, 5xx, 429, oversized or malformed body).
 */
async function verifyAccessToken(cfg: SupabaseServerConfig, token: string, fetchFn: typeof fetch): Promise<VerifyResult> {
  let res: Response;
  try {
    res = await fetchFn(`${cfg.url}/auth/v1/user`, {
      method: "GET",
      headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, failure: "unavailable" };
  }

  if (!res.ok) {
    try {
      await res.body?.cancel();
    } catch {
      /* nothing more to do */
    }
    // Throttling and upstream faults are not a verdict on the token.
    if (res.status === 408 || res.status === 429 || res.status >= 500) return { ok: false, failure: "unavailable" };
    return { ok: false, failure: "unauthorized" };
  }

  const text = await readBoundedText(res, MAX_AUTH_RESPONSE_BYTES);
  if (text === null) return { ok: false, failure: "unavailable" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, failure: "unavailable" };
  }
  if (!isRecord(parsed) || !isUuid(parsed.id)) return { ok: false, failure: "unavailable" };
  if (!hasGoogleIdentity(parsed)) return { ok: false, failure: "unauthorized" };
  return { ok: true, user: { id: parsed.id.toLowerCase(), email: safeEmail(parsed.email) } };
}

/**
 * Who sent this request:
 *   signed_in     a token Supabase verified (with a Google identity)
 *   anonymous     no token at all
 *   rejected      a malformed header or a token Supabase rejected (an ended session)
 *   unavailable   a token, but no Supabase configured or no usable answer from it
 * Without a token this makes no network call.
 */
export type RequestAuth =
  | { status: "signed_in"; user: VerifiedUser }
  | { status: "anonymous" }
  | { status: "rejected" }
  | { status: "unavailable" };

export async function authenticateRequest(request: Request, fetchFn: typeof fetch = fetch): Promise<RequestAuth> {
  const bearer = extractBearerToken(request);
  if (bearer.kind === "none") return { status: "anonymous" };
  if (bearer.kind === "invalid") return { status: "rejected" };
  const cfg = supabaseServerConfig();
  if (!cfg) return { status: "unavailable" };
  const result = await verifyAccessToken(cfg, bearer.token, fetchFn);
  if (result.ok) return { status: "signed_in", user: result.user };
  return { status: result.failure === "unauthorized" ? "rejected" : "unavailable" };
}

/**
 * One row per person who has scanned while signed in (`scan_users`): first and last seen, and
 * a best-effort count (read then write, not atomic). Never throws: a failed write must not
 * turn a scan into an error. Moved from the retired lib/auth/claim.ts (2026-12-06).
 */
export async function upsertScanUser(user: VerifiedUser, fetchFn: typeof fetch = fetch): Promise<void> {
  const cfg = supabaseServerConfig();
  if (!cfg) return;
  const now = new Date().toISOString();
  const headers = { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` };
  let scans = 0;
  let firstSeenAt = now;
  try {
    const existing = await fetchFn(`${cfg.url}/rest/v1/scan_users?user_id=eq.${encodeURIComponent(user.id)}&select=scans,first_seen_at&limit=1`, {
      headers,
      signal: AbortSignal.timeout(8_000),
    });
    if (existing.ok) {
      const rows = (await existing.json()) as Array<{ scans?: number; first_seen_at?: string }>;
      if (Array.isArray(rows) && rows[0]) {
        scans = Number(rows[0].scans) || 0;
        firstSeenAt = rows[0].first_seen_at ?? now;
      }
    }
  } catch {
    // A first sighting, then.
  }
  try {
    await fetchFn(`${cfg.url}/rest/v1/scan_users?on_conflict=user_id`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([{ user_id: user.id, email: user.email, first_seen_at: firstSeenAt, last_seen_at: now, scans: scans + 1 }]),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    // Best effort.
  }
}
