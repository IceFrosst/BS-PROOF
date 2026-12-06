/*
 * A fake Supabase for the sign-in and history tests: Auth (`/auth/v1/user`), the `scan_runs`
 * and `scan_users` tables over PostgREST, and Storage (sign, delete, upload). It applies the
 * filters the app sends (eq, lt, not.is.null), so a missing owner filter shows up as another
 * person's row leaking, and it returns EVERY column whatever `select` asks for, so the app's own
 * allow-lists are what keep private columns in. Every call is recorded.
 *
 * Tokens: "good-token" -> USER (Google), "other-token" -> OTHER (Google), "no-google-token" -> a
 * user with only an email identity, "down-token" -> Auth answers 503; anything else -> 401.
 */
export const SB_URL = "https://fake-project.supabase.co";
export const SB_KEY = "sb_service_role_secret_test_key";
export const USER = { id: "11111111-1111-4111-8111-111111111111", email: "me@example.com" };
export const OTHER = { id: "22222222-2222-4222-8222-222222222222", email: "other@example.com" };

export type Row = Record<string, unknown>;

export interface FakeSupabase {
  fetch: typeof fetch;
  rows: Row[];
  users: Row[];
  calls: Array<{ method: string; url: string; body: string | null }>;
  /** Next storage DELETE answers this status (default 200). */
  storageDeleteStatus: number;
  /** The sign endpoint fails. */
  signFails: boolean;
}

function authUser(token: string): Response {
  const google = { identities: [{ provider: "google" }], app_metadata: { provider: "google", providers: ["google"] } };
  if (token === "good-token") return Response.json({ id: USER.id, email: USER.email, ...google });
  if (token === "other-token") return Response.json({ id: OTHER.id, email: OTHER.email, ...google });
  if (token === "no-google-token") return Response.json({ id: USER.id, email: USER.email, identities: [{ provider: "email" }], app_metadata: { provider: "email" } });
  if (token === "down-token") return new Response("upstream", { status: 503 });
  return new Response(JSON.stringify({ msg: "invalid JWT" }), { status: 401 });
}

/** PostgREST-style filters: eq, lt, not.is.null. */
function matches(row: Row, params: URLSearchParams): boolean {
  for (const [key, value] of params) {
    if (["select", "order", "limit", "on_conflict"].includes(key)) continue;
    const v = row[key];
    if (value.startsWith("eq.")) {
      if (String(v ?? "") !== value.slice(3)) return false;
    } else if (value.startsWith("lt.")) {
      if (!(typeof v === "string" && Date.parse(v) < Date.parse(value.slice(3)))) return false;
    } else if (value === "not.is.null") {
      if (v === null || v === undefined) return false;
    }
  }
  return true;
}

function withAlias(row: Row): Row {
  const analysis = row.analysis as Row | null | undefined;
  return { ...row, ingredients: analysis?.ingredients ?? null };
}

export function fakeSupabase(seed: Row[] = [], other: typeof fetch | null = null): FakeSupabase {
  const fake: FakeSupabase = { rows: seed.map((r) => ({ ...r })), users: [], calls: [], storageDeleteStatus: 200, signFails: false, fetch: null as unknown as typeof fetch };
  fake.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    const method = (init?.method ?? "GET").toUpperCase();
    const body = typeof init?.body === "string" ? init.body : null;
    if (!url.href.startsWith(SB_URL)) return other ? other(input, init) : new Response("unexpected", { status: 500 });
    fake.calls.push({ method, url: url.href, body });
    const headers = new Headers(init?.headers);
    const path = url.pathname;

    if (path === "/auth/v1/user") return authUser((headers.get("authorization") ?? "").replace(/^Bearer /, ""));
    if (headers.get("apikey") !== SB_KEY) return new Response("no key", { status: 401 });

    if (path === "/rest/v1/scan_runs") {
      if (method === "POST") {
        // created_at is the table's default (docs/scan-history.sql).
        for (const r of JSON.parse(body!) as Row[]) fake.rows.push({ created_at: new Date().toISOString(), ...r });
        return new Response(null, { status: 201 });
      }
      if (method === "DELETE") {
        const gone = fake.rows.filter((r) => matches(r, url.searchParams));
        fake.rows = fake.rows.filter((r) => !gone.includes(r));
        return Response.json(gone);
      }
      const limit = Number(url.searchParams.get("limit") ?? 1000);
      const found = fake.rows
        .filter((r) => matches(r, url.searchParams))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || String(b.id).localeCompare(String(a.id)))
        .slice(0, limit)
        .map(withAlias);
      return Response.json(found);
    }
    if (path === "/rest/v1/scan_users") {
      if (method === "POST") {
        fake.users.push(...(JSON.parse(body!) as Row[]));
        return new Response(null, { status: 201 });
      }
      return Response.json([]);
    }
    if (path.startsWith("/storage/v1/object/sign/scan-images/")) {
      if (fake.signFails) return new Response("nope", { status: 500 });
      const object = path.slice("/storage/v1/object/sign/".length);
      return Response.json({ signedURL: `/object/sign/${object}?token=signed-test-token` });
    }
    if (path.startsWith("/storage/v1/object/scan-images/")) {
      if (method === "DELETE") return new Response(fake.storageDeleteStatus < 300 ? "{}" : "err", { status: fake.storageDeleteStatus });
      return new Response("{}", { status: 200 });
    }
    return new Response("unexpected", { status: 500 });
  }) as typeof fetch;
  return fake;
}

/** A saved run as the new app writes it, owned by `owner`. */
export function savedRun(id: string, owner: string | null, createdAt: string, extra: Row = {}): Row {
  return {
    id,
    user_id: owner,
    user_email: owner ? "private@example.com" : null,
    created_at: createdAt,
    source: "photo",
    status: "graded_draft",
    history_contract: owner ? "ScanAnalysisV1" : null,
    request: { content_type: "image/png", size_bytes: 64 },
    app_version: { package_version: "0.1.0" },
    image_bucket: "scan-images",
    image_path: `${id}/original.png`,
    image_mime_type: "image/png",
    image_bytes: 64,
    image_sha256: "secret-sha",
    image_status: "stored",
    analysis: {
      schema_version: "ScanAnalysisV1",
      analyzed_at: createdAt,
      source: "photo",
      status: "graded_draft",
      basis_legend: {},
      meta: { timing_s: 1, stages: {}, provider_configured: true, models: { vision: null, text: null }, prompt_versions: {} },
      persistence: { status: "stored", image: { path: `${id}/original.png`, sha256: "secret-sha" } },
      ingredients: [
        { ingredient: "creatine", ingredient_label: "Creatine", form: "creatine_monohydrate", form_label: "Creatine monohydrate", status: "graded_draft", primary: true },
      ],
    },
    ...extra,
  };
}
