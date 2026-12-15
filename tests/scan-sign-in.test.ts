// @vitest-environment node
/*
 * POST /api/scan and sign-in (founder 2026-12-06): a photo scan needs a verified Google sign-in,
 * checked before the photo is read and before any model call; a typed scan never needs it and
 * never fails because of it; a signed-in result is saved with its owner and History marker; the
 * answer's `history` says whether it went into History. Model and label read are faked
 * (tests/fixtures/scan-fakes.ts), Supabase is tests/fixtures/supabase-fake.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChatJsonFn } from "@/lib/analyze/llm";
import type { LabelRead } from "@/lib/analyze/vision";

import { compatFixture, companyFixture, fakeChatJson, fakeFetch, label, literatureWarningsFixture, priorFixture } from "./fixtures/scan-fakes";
import { SB_KEY, SB_URL, USER, fakeSupabase, type FakeSupabase } from "./fixtures/supabase-fake";

const edge = vi.hoisted(() => ({ labelReads: 0, label: null as LabelRead | null, chat: null as ChatJsonFn | null }));

vi.mock("@/lib/analyze/llm", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/analyze/llm")>();
  return { ...real, providerConfigured: () => true, chatJson: ((r: Parameters<ChatJsonFn>[0]) => edge.chat!(r)) as ChatJsonFn };
});

vi.mock("@/lib/analyze/vision", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/analyze/vision")>();
  return {
    ...real,
    analyzerEnabled: () => true,
    readLabel: async () => {
      edge.labelReads += 1;
      return structuredClone(edge.label!);
    },
  };
});

const { GET, POST } = await import("@/app/api/scan/route");

const KEYS = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SCAN_REQUIRE_SIGN_IN", "SCAN_HISTORY_REQUIRED", "LABEL_ANALYZER_ENABLED",
  "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_GOOGLE_CLIENT_ID"] as const;
const saved: Record<string, string | undefined> = {};
let sb: FakeSupabase;

beforeEach(() => {
  for (const k of KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  process.env.SUPABASE_URL = SB_URL;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SB_KEY;
  edge.labelReads = 0;
  edge.label = label();
  edge.chat = fakeChatJson({
    "company profile": companyFixture,
    compatibility: compatFixture,
    "evidence prior": { ...structuredClone(priorFixture), ingredient: "Creatine" },
    "literature warnings": literatureWarningsFixture,
  });
  sb = fakeSupabase([], fakeFetch({}));
  vi.stubGlobal("fetch", sb.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

function photo(token: string | null = "good-token", contentType = "image/png"): Request {
  const form = new FormData();
  form.set("image", new File([new Uint8Array(64)], "label.png", { type: contentType }));
  return new Request("http://test/api/scan", { method: "POST", body: form, headers: token ? { authorization: `Bearer ${token}` } : {} });
}

function typed(token: string | null = null, form = "creatine_monohydrate"): Request {
  return new Request("http://test/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ source: "manual", ingredient: "creatine", form }),
  });
}

const storageUploads = () => sb.calls.filter((c) => c.url.includes("/storage/v1/object/scan-images/") && c.method === "POST");

describe("a photo scan needs sign-in", () => {
  for (const [name, token, http, status] of [
    ["no token", null, 401, "sign_in_required"],
    ["an ended session", "expired-token", 401, "sign_in_required"],
    ["a user without Google", "no-google-token", 401, "sign_in_required"],
    ["Auth not answering", "down-token", 503, "sign_in_unavailable"],
  ] as const) {
    it(`${name}: ${http} ${status}, with no label read, no upload and no run saved`, async () => {
      const res = await POST(photo(token));
      expect(res.status).toBe(http);
      const body = await res.json();
      expect(body.status).toBe(status);
      expect(body.error).toMatch(/list/);
      expect(edge.labelReads).toBe(0);
      expect(storageUploads()).toEqual([]);
      expect(sb.rows).toEqual([]);
    });
  }

  it("sign-in not configured: 503 sign_in_unavailable (fail closed), even with a token", async () => {
    delete process.env.SUPABASE_URL;
    for (const token of [null, "good-token"]) {
      const res = await POST(photo(token));
      expect(res.status).toBe(503);
      expect((await res.json()).status).toBe("sign_in_unavailable");
    }
    expect(edge.labelReads).toBe(0);
  });

  it("the gate comes before the body is read: an unsupported type without sign-in is still 401", async () => {
    const res = await POST(photo(null, "image/tiff"));
    expect(res.status).toBe(401);
  });

  it("signed in: the scan runs, saved with its owner and History marker, and says so", async () => {
    const res = await POST(photo("good-token"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("graded_draft");
    expect(body.history).toEqual({ saved: true });
    expect(edge.labelReads).toBe(1);
    expect(sb.rows[0]).toMatchObject({ id: body.run_id, user_id: USER.id, user_email: USER.email, history_contract: "ScanAnalysisV1", image_status: "stored" });
    expect(sb.users[0]).toMatchObject({ user_id: USER.id, email: USER.email });
  });

  it("an error answer is recorded without its owner and without its photo, never in History", async () => {
    edge.label = label({ is_supplement_label: false, ingredient_vocab_id: null, ingredient_label_text: null, form_vocab_id: null, confidence: "high", unreadable_reason: null });
    const body = await (await POST(photo("good-token"))).json();
    expect(body.status).toBe("not_a_supplement_label");
    expect(body.history).toEqual({ saved: false, reason: "not_a_result" });
    expect(sb.rows[0].user_id).toBeUndefined();
    expect(sb.rows[0].user_email).toBeUndefined();
    expect(sb.rows[0].history_contract).toBeUndefined();
    expect(sb.rows[0]).toMatchObject({ image_status: "not_kept", image_path: null, image_sha256: null });
    expect(storageUploads()).toEqual([]);
  });

  it("with sign-in off, a signed-out error photo is still kept as before (no person attached)", async () => {
    process.env.SCAN_REQUIRE_SIGN_IN = "0";
    edge.label = label({ is_supplement_label: false, ingredient_vocab_id: null, ingredient_label_text: null, form_vocab_id: null, confidence: "high", unreadable_reason: null });
    await POST(photo(null));
    expect(sb.rows[0].image_status).toBe("stored");
  });

  it("SCAN_REQUIRE_SIGN_IN=0 lets a photo through without sign-in (signed out, not in History)", async () => {
    process.env.SCAN_REQUIRE_SIGN_IN = "0";
    const res = await POST(photo(null));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "signed_out" });
    expect(sb.rows[0].user_id).toBeUndefined();
  });

  it("a typo in the switch leaves sign-in on", async () => {
    process.env.SCAN_REQUIRE_SIGN_IN = "disabled";
    expect((await POST(photo(null))).status).toBe(401);
  });

  // Founder 2026-12-15: main merged before the accounts exist. A deployment with no sign-in
  // value at all keeps photo scans open, as before sign-in; any one value set keeps the gate.
  it("sign-in not set up at all (none of the five values): a photo goes through, signed out", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const res = await POST(photo(null));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "signed_out" });
    expect((await (await GET()).json()).photo_sign_in_required).toBe(false);
  });

  it("any one sign-in value set: the gate stays on and fails closed", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "client.apps.googleusercontent.com";
    const res = await POST(photo(null));
    expect(res.status).toBe(503);
    expect((await res.json()).status).toBe("sign_in_unavailable");
    expect((await (await GET()).json()).photo_sign_in_required).toBe(true);
    expect(edge.labelReads).toBe(0);
  });

  it("SCAN_REQUIRE_SIGN_IN=1 keeps the gate on even with nothing set up", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SCAN_REQUIRE_SIGN_IN = "1";
    expect((await POST(photo(null))).status).toBe(503);
    expect(edge.labelReads).toBe(0);
  });

  it("GET /api/scan says whether a photo needs sign-in", async () => {
    expect((await (await GET()).json()).photo_sign_in_required).toBe(true);
    process.env.SCAN_REQUIRE_SIGN_IN = "0";
    expect((await (await GET()).json()).photo_sign_in_required).toBe(false);
  });
});

describe("a typed scan never needs sign-in", () => {
  it("signed out: answers, saved without an owner, not in History", async () => {
    const res = await POST(typed(null));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.history).toEqual({ saved: false, reason: "signed_out" });
    expect(sb.rows[0].user_id).toBeUndefined();
    expect(sb.calls.some((c) => c.url.includes("/auth/v1/"))).toBe(false);
  });

  it("signed in: in History", async () => {
    const body = await (await POST(typed("good-token"))).json();
    expect(body.history).toEqual({ saved: true });
    expect(sb.rows[0]).toMatchObject({ user_id: USER.id, history_contract: "ScanAnalysisV1" });
  });

  it("an ended session still answers, not in History, and says why", async () => {
    const res = await POST(typed("expired-token"));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "session_ended" });
    expect(sb.rows[0].user_id).toBeUndefined();
  });

  it("Auth not answering still answers, not in History", async () => {
    const res = await POST(typed("down-token"));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "unavailable" });
  });

  it("history not configured: answers, not in History", async () => {
    delete process.env.SUPABASE_URL;
    const res = await POST(typed("good-token"));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "unavailable" });
  });

  it("the store failing: answers, not in History (failed)", async () => {
    vi.stubGlobal("fetch", (async (input: string | URL | Request, init?: RequestInit) =>
      String(input).includes("/rest/v1/scan_runs") ? new Response("down", { status: 500 }) : sb.fetch(input, init)) as typeof fetch);
    const res = await POST(typed("good-token"));
    expect(res.status).toBe(200);
    expect((await res.json()).history).toEqual({ saved: false, reason: "failed" });
  });
});
