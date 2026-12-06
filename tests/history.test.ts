// @vitest-environment node
/*
 * The history routes (app/api/history/, founder 2026-12-06): only the verified person's own
 * scans, never the old app's rows, paging, the 5-minute photo link minted only for the owner,
 * delete (photo first, the row kept if the photo cannot be deleted), and no private column
 * leaving the server. Supabase is tests/fixtures/supabase-fake.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as list } from "@/app/api/history/route";
import { DELETE as remove, GET as detail } from "@/app/api/history/[id]/route";

import { OTHER, SB_KEY, SB_URL, USER, fakeSupabase, savedRun, type FakeSupabase } from "./fixtures/supabase-fake";

const KEYS = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const;
const saved: Record<string, string | undefined> = {};

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const THEIRS = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const OLD_APP = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

let sb: FakeSupabase;

beforeEach(() => {
  for (const k of KEYS) saved[k] = process.env[k];
  process.env.SUPABASE_URL = SB_URL;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SB_KEY;
  sb = fakeSupabase([
    savedRun(A, USER.id, "2026-12-06T10:00:00.000Z"),
    savedRun(B, USER.id, "2026-12-06T11:00:00.000Z", { source: "manual", image_status: "not_applicable", image_path: null, image_bucket: null }),
    savedRun(THEIRS, OTHER.id, "2026-12-06T12:00:00.000Z"),
    // The old app's row: owned, but never marked for History.
    savedRun(OLD_APP, USER.id, "2026-10-01T09:00:00.000Z", { history_contract: null }),
  ]);
  vi.stubGlobal("fetch", sb.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const req = (path: string, token: string | null = "good-token", method = "GET") =>
  new Request(`http://test${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

describe("who may ask", () => {
  for (const [name, token, http, status] of [
    ["no token", null, 401, "sign_in_required"],
    ["a rejected token", "expired-token", 401, "sign_in_required"],
    ["a malformed header", "has spaces", 401, "sign_in_required"],
    ["a user without Google", "no-google-token", 401, "sign_in_required"],
    ["Auth not answering", "down-token", 503, "history_unavailable"],
  ] as const) {
    it(`${name}: ${http} ${status}, and no table read`, async () => {
      const res = await list(req("/api/history/", token));
      expect(res.status).toBe(http);
      expect((await res.json()).status).toBe(status);
      expect(sb.calls.some((c) => c.url.includes("/rest/v1/"))).toBe(false);
    });
  }

  it("not configured: 503 before anything else", async () => {
    delete process.env.SUPABASE_URL;
    const res = await list(req("/api/history/"));
    expect(res.status).toBe(503);
    expect((await res.json()).status).toBe("history_unavailable");
    expect(sb.calls).toEqual([]);
  });
});

describe("the list", () => {
  it("only the person's own History rows, newest first, summarised, nothing private", async () => {
    const res = await list(req("/api/history/"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.scans.map((s: { id: string }) => s.id)).toEqual([B, A]);
    expect(body.next).toBeNull();
    expect(body.scans[1]).toEqual({
      id: A,
      created_at: "2026-12-06T10:00:00.000Z",
      source: "photo",
      has_photo: true,
      ingredients: [{ ingredient_label: "Creatine", form_label: "Creatine monohydrate", status: "graded_draft" }],
    });
    expect(body.scans[0].has_photo).toBe(false);
    const text = JSON.stringify(body);
    for (const secret of ["private@example.com", "secret-sha", "original.png", "user_id", SB_KEY]) expect(text).not.toContain(secret);
    // The owner and History filters are in the query itself.
    const query = sb.calls.find((c) => c.url.includes("/rest/v1/scan_runs"))!.url;
    expect(query).toContain(`user_id=eq.${USER.id}`);
    expect(query).toContain("history_contract=not.is.null");
  });

  it("another person sees only theirs", async () => {
    const body = await (await list(req("/api/history/", "other-token"))).json();
    expect(body.scans.map((s: { id: string }) => s.id)).toEqual([THEIRS]);
  });

  it("pages of 20 with `next`, and `before` continues", async () => {
    for (let i = 0; i < 25; i++) {
      const id = `eeeeeeee-eeee-4eee-8eee-${String(i).padStart(12, "0")}`;
      sb.rows.push(savedRun(id, USER.id, `2026-12-05T${String(i).padStart(2, "0")}:00:00.000Z`));
    }
    const first = await (await list(req("/api/history/"))).json();
    expect(first.scans).toHaveLength(20);
    expect(first.next).toBe(first.scans[19].created_at);
    const second = await (await list(req(`/api/history/?before=${encodeURIComponent(first.next)}`))).json();
    expect(second.scans).toHaveLength(7); // 27 in all
    expect(second.next).toBeNull();
    expect(new Set([...first.scans, ...second.scans].map((s: { id: string }) => s.id)).size).toBe(27);
  });

  it("a `before` that is not a timestamp is refused, never passed on", async () => {
    const res = await list(req("/api/history/?before=2026-01-01%26user_id%3Deq.x"));
    expect(res.status).toBe(400);
    expect(sb.calls.some((c) => c.url.includes("/rest/v1/"))).toBe(false);
  });

  it("a store failure is 502 failed, with no store text", async () => {
    vi.stubGlobal("fetch", (async (input: string | URL | Request, init?: RequestInit) =>
      String(input).includes("/rest/v1/") ? new Response("db exploded: password=...", { status: 500 }) : sb.fetch(input, init)) as typeof fetch);
    const res = await list(req("/api/history/"));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("exploded");
  });
});

describe("one scan", () => {
  it("the saved answer through the allow-list, run_id restated, and a 5-minute photo link", async () => {
    const res = await detail(req(`/api/history/${A}/`), ctx(A));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe(A);
    expect(body.scan.run_id).toBe(A);
    expect(body.scan.ingredients[0].ingredient_label).toBe("Creatine");
    expect(body.scan.persistence).toBeUndefined();
    expect(body.photo_url).toBe(`${SB_URL}/storage/v1/object/sign/scan-images/${A}/original.png?token=signed-test-token`);
    const sign = sb.calls.find((c) => c.url.includes("/object/sign/"))!;
    expect(JSON.parse(sign.body!)).toEqual({ expiresIn: 300 });
    expect(JSON.stringify(body)).not.toContain("secret-sha");
  });

  it("a typed scan has no photo link; a failed link leaves it null, not the scan", async () => {
    expect((await (await detail(req(`/api/history/${B}/`), ctx(B))).json()).photo_url).toBeNull();
    sb.signFails = true;
    const res = await detail(req(`/api/history/${A}/`), ctx(A));
    expect(res.status).toBe(200);
    expect((await res.json()).photo_url).toBeNull();
  });

  it("another person's scan, the old app's, a missing one and a non-UUID are all 404, with no link minted", async () => {
    for (const id of [THEIRS, OLD_APP, "ffffffff-ffff-4fff-8fff-ffffffffffff", "../../etc"]) {
      const res = await detail(req(`/api/history/${id}/`), ctx(id));
      expect(res.status, id).toBe(404);
    }
    expect(sb.calls.some((c) => c.url.includes("/object/sign/"))).toBe(false);
  });
});

describe("delete", () => {
  it("the photo, then the row; then it is gone", async () => {
    const res = await remove(req(`/api/history/${A}/`, "good-token", "DELETE"), ctx(A));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "deleted" });
    const writes = sb.calls.filter((c) => c.method === "DELETE").map((c) => new URL(c.url).pathname);
    expect(writes).toEqual([`/storage/v1/object/scan-images/${A}/original.png`, "/rest/v1/scan_runs"]);
    expect(sb.rows.some((r) => r.id === A)).toBe(false);
    expect((await detail(req(`/api/history/${A}/`), ctx(A))).status).toBe(404);
  });

  it("a photo that cannot be deleted keeps the row (try again); an already-missing photo is fine", async () => {
    sb.storageDeleteStatus = 500;
    expect((await remove(req(`/api/history/${A}/`, "good-token", "DELETE"), ctx(A))).status).toBe(502);
    expect(sb.rows.some((r) => r.id === A)).toBe(true);
    sb.storageDeleteStatus = 404;
    expect((await remove(req(`/api/history/${A}/`, "good-token", "DELETE"), ctx(A))).status).toBe(200);
  });

  it("someone else's scan or the old app's is 404 and untouched", async () => {
    for (const id of [THEIRS, OLD_APP]) {
      expect((await remove(req(`/api/history/${id}/`, "good-token", "DELETE"), ctx(id))).status).toBe(404);
      expect(sb.rows.some((r) => r.id === id)).toBe(true);
    }
    expect(sb.calls.some((c) => c.method === "DELETE")).toBe(false);
  });

  it("without sign-in, nothing is deleted", async () => {
    expect((await remove(req(`/api/history/${A}/`, null, "DELETE"), ctx(A))).status).toBe(401);
    expect(sb.rows.some((r) => r.id === A)).toBe(true);
  });
});
