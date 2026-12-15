// @vitest-environment node
// Node, not jsdom: the photo cases send a real multipart Request through `request.formData()`,
// which jsdom's FormData/File do not serialise for Node's Request (same as scan-history-route).
/*
 * THE API CONTRACT, enforced (docs/API.md; lib/api/contract.ts; founder 2026-11-30: the
 * frontend is rebuilt against it).
 *
 * Every case calls the REAL route handlers. Only the edges are faked: the model
 * (`lib/analyze/llm`), the label read (`lib/analyze/vision`) and the network (`fetch`).
 * The grades are the real committed export (data/v3/grades/); the model-written text is
 * the canned fixture text (tests/fixtures/scan-fakes.ts), illustrative only.
 *
 * For each case:
 *   1. the response validates against its generated schema (schemas/api/<Type>.json,
 *      `npm run api:schemas`);
 *   2. the response equals the committed example docs/api/examples/<case>.json, with
 *      volatile values (run ids, timestamps, timings, deployment ids) replaced by fixed
 *      placeholders.
 *
 * A contract change is accepted by regenerating and reviewing the diff:
 *   UPDATE_API_EXAMPLES=1 npx vitest run tests/api-contract.test.ts
 */
import fs from "node:fs";
import path from "node:path";

import Ajv from "ajv";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { ChatJsonFn } from "@/lib/analyze/llm";
import type { LabelRead } from "@/lib/analyze/vision";

import {
  active,
  compatFixture,
  companyFixture,
  fakeChatJson,
  fakeFetch,
  label,
  literatureWarningsFixture,
  priorFixture,
} from "./fixtures/scan-fakes";
import { SB_KEY, SB_URL, USER, fakeSupabase, savedRun } from "./fixtures/supabase-fake";

const edge = vi.hoisted(() => ({
  provider: true,
  analyzer: true,
  chat: null as ChatJsonFn | null,
  label: null as LabelRead | null,
}));

vi.mock("@/lib/analyze/llm", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/analyze/llm")>();
  return {
    ...real,
    providerConfigured: () => edge.provider,
    chatJson: ((request: Parameters<ChatJsonFn>[0]) => edge.chat!(request)) as ChatJsonFn,
  };
});

vi.mock("@/lib/analyze/vision", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/analyze/vision")>();
  return {
    ...real,
    analyzerEnabled: () => edge.analyzer,
    readLabel: async () => {
      if (!edge.label) throw new Error("no fixture label");
      return structuredClone(edge.label);
    },
  };
});

const ROOT = process.cwd();
const EXAMPLES = path.join(ROOT, "docs", "api", "examples");
const SCHEMAS = path.join(ROOT, "schemas", "api");
const UPDATE = process.env.UPDATE_API_EXAMPLES === "1";

/* ------------------------------------------------------------------ helpers */

const ENV_KEYS = [
  "LABEL_ANALYZER_ENABLED", "SCAN_HISTORY_REQUIRED", "SCAN_REQUIRE_SIGN_IN", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY",
  "VERCEL_GIT_COMMIT_SHA", "VERCEL_GIT_COMMIT_REF", "VERCEL_DEPLOYMENT_ID", "VERCEL_ENV", "VERCEL_URL",
];
const saved: Record<string, string | undefined> = {};

function prior(ingredient: string) {
  return { ...structuredClone(priorFixture), ingredient, summary: `Illustrative model text for ${ingredient} (a test fixture, not a real model answer).` };
}

function modelAnswers(ingredient: string): ChatJsonFn {
  return fakeChatJson({
    "company profile": companyFixture,
    compatibility: compatFixture,
    "evidence prior": prior(ingredient),
    "literature warnings": literatureWarningsFixture,
  });
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Volatile values -> fixed placeholders, so an example is stable and still schema-valid. */
function stable(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((v) => stable(v));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "stages" && v && typeof v === "object") {
        out[k] = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([s, t]) => [s, typeof t === "number" ? 0 : t]));
      } else if (k === "app_version" && v && typeof v === "object") {
        out[k] = { ...(v as Record<string, unknown>), package_version: "0.0.0" };
      } else {
        out[k] = stable(v, k);
      }
    }
    return out;
  }
  if (typeof value === "string" && ISO.test(value)) return "2026-01-01T00:00:00Z";
  if (typeof value === "string" && UUID.test(value)) return "00000000-0000-4000-8000-000000000000";
  if (typeof value === "number" && (key === "timing_s" || key === "elapsed_s")) return 0;
  return value;
}

const json = (body: unknown, token?: string) =>
  new Request("http://test/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });

function photo(bytes = 64, type = "image/png"): Request {
  const form = new FormData();
  form.set("image", new File([new Uint8Array(bytes)], "label.png", { type }));
  return new Request("http://test/api/scan", { method: "POST", body: form });
}

interface Case {
  name: string;
  schema:
    | "ScanResponse"
    | "ScanError"
    | "ScanCapabilities"
    | "HistoryList"
    | "HistoryDetail"
    | "HistoryDeleted"
    | "HistoryError"
    | "WaitlistResponse"
    | "WaitlistCapabilities";
  http: number;
  run: () => Promise<Response>;
}

/* -------------------------------------------------------------------- cases */

const scanRoute = () => import("@/app/api/scan/route");
const historyRoute = () => import("@/app/api/history/route");
const historyScanRoute = () => import("@/app/api/history/[id]/route");

/** Supabase faked (tests/fixtures/supabase-fake.ts), with one saved scan of USER's. */
const SAVED_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
function withSupabase() {
  process.env.SUPABASE_URL = SB_URL;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SB_KEY;
  const sb = fakeSupabase([savedRun(SAVED_ID, USER.id, "2026-12-06T10:00:00.000Z")], fakeFetch({}));
  vi.stubGlobal("fetch", sb.fetch);
  return sb;
}
const signedIn = (path: string, method = "GET", token: string | null = "good-token") =>
  new Request(`http://test${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });
const idParams = (id: string) => ({ params: Promise.resolve({ id }) });
const waitlistRoute = () => import("@/app/api/waitlist/route");
const gradedRoute = () => import("@/app/api/graded/route");

const CASES: Case[] = [
  { name: "get-scan", schema: "ScanCapabilities", http: 200, run: async () => (await scanRoute()).GET() },
  {
    name: "manual-creatine-monohydrate", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Creatine");
      return (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate", dose: { value: 5, unit: "g" }, servings_per_day: 1 }));
    },
  },
  {
    name: "manual-vitamin-d3", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Vitamin D");
      return (await scanRoute()).POST(json({ source: "manual", ingredient: "vitamin_d", form: "vitamin_d3_cholecalciferol", dose: { value: 50, unit: "mcg" }, servings_per_day: 1 }));
    },
  },
  {
    name: "manual-creatine-hcl", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Creatine");
      return (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_hcl", dose: null, servings_per_day: null }));
    },
  },
  {
    name: "manual-magnesium-not-graded", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Magnesium");
      return (await scanRoute()).POST(json({ source: "manual", ingredient: "magnesium", form: "magnesium_citrate", dose: { value: 200, unit: "mg" }, servings_per_day: 1 }));
    },
  },
  {
    name: "manual-no-model-provider", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.provider = false;
      return (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate" }));
    },
  },
  {
    name: "photo-creatine-label", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Creatine");
      edge.label = label();
      return (await scanRoute()).POST(photo());
    },
  },
  {
    // One graded and one ungraded ingredient on the same label: ingredients[] answers each.
    name: "photo-two-ingredients", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Creatine");
      edge.label = label({
        is_multi_ingredient: true,
        other_actives: ["Magnesium (as magnesium citrate)"],
        actives: [
          active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate"),
          active("Magnesium (as magnesium citrate)", 200, "200 mg", "as magnesium citrate", "magnesium", "magnesium_citrate"),
        ],
        evidence_spans: ["Creatine Monohydrate 5 g", "Magnesium (as magnesium citrate) 200 mg"],
      });
      return (await scanRoute()).POST(photo());
    },
  },
  {
    name: "photo-ingredient-not-supported", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.chat = modelAnswers("Shilajit");
      edge.label = label({ ingredient_vocab_id: null, ingredient_label_text: "Shilajit", form_vocab_id: null, compound_dose_mg: 500, dose_unit_as_printed: "500 mg", actives: [], evidence_spans: ["Shilajit 500 mg"] });
      return (await scanRoute()).POST(photo());
    },
  },
  {
    name: "photo-not-a-supplement-label", schema: "ScanResponse", http: 200,
    run: async () => {
      edge.label = label({ is_supplement_label: false, ingredient_vocab_id: null, ingredient_label_text: null, form_vocab_id: null, confidence: "high", unreadable_reason: null });
      return (await scanRoute()).POST(photo());
    },
  },
  {
    name: "error-manual-input-invalid", schema: "ScanError", http: 400,
    run: async () => (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "magnesium_oxide" })),
  },
  {
    name: "error-bad-request", schema: "ScanError", http: 400,
    run: async () => (await scanRoute()).POST(json({ ingredient: "creatine" })),
  },
  {
    name: "error-photo-analyzer-unavailable", schema: "ScanError", http: 503,
    run: async () => {
      edge.analyzer = false;
      return (await scanRoute()).POST(photo());
    },
  },
  {
    name: "error-photo-unsupported-type", schema: "ScanError", http: 415,
    run: async () => (await scanRoute()).POST(photo(64, "image/tiff")),
  },
  {
    name: "error-manual-too-large", schema: "ScanError", http: 413,
    run: async () => (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate", pad: "x".repeat(17 * 1024) })),
  },
  {
    // Sign-in is on (the default), Supabase is configured, no token.
    name: "error-photo-sign-in-required", schema: "ScanError", http: 401,
    run: async () => {
      delete process.env.SCAN_REQUIRE_SIGN_IN;
      withSupabase();
      return (await scanRoute()).POST(photo());
    },
  },
  {
    name: "error-photo-sign-in-unavailable", schema: "ScanError", http: 503,
    run: async () => {
      // A deployment meant to have sign-in whose Supabase is missing (with nothing set up at
      // all, photos stay open: founder 2026-12-15).
      process.env.SCAN_REQUIRE_SIGN_IN = "1";
      return (await scanRoute()).POST(photo());
    },
  },
  {
    // A real signed-in typed scan, then the list.
    name: "history-list", schema: "HistoryList", http: 200,
    run: async () => {
      withSupabase();
      await (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate", dose: { value: 5, unit: "g" }, servings_per_day: 1 }, "good-token"));
      return (await historyRoute()).GET(signedIn("/api/history/"));
    },
  },
  {
    // A real signed-in typed scan, read back as saved.
    name: "history-scan", schema: "HistoryDetail", http: 200,
    run: async () => {
      withSupabase();
      const made = await (await scanRoute()).POST(json({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate", dose: { value: 5, unit: "g" }, servings_per_day: 1 }, "good-token"));
      const id = (await made.json()).run_id as string;
      return (await historyScanRoute()).GET(signedIn(`/api/history/${id}/`), idParams(id));
    },
  },
  {
    name: "history-deleted", schema: "HistoryDeleted", http: 200,
    run: async () => {
      withSupabase();
      return (await historyScanRoute()).DELETE(signedIn(`/api/history/${SAVED_ID}/`, "DELETE"), idParams(SAVED_ID));
    },
  },
  {
    name: "history-sign-in-required", schema: "HistoryError", http: 401,
    run: async () => {
      withSupabase();
      return (await historyRoute()).GET(signedIn("/api/history/", "GET", null));
    },
  },
  {
    name: "history-not-found", schema: "HistoryError", http: 404,
    run: async () => {
      withSupabase();
      return (await historyScanRoute()).GET(signedIn(`/api/history/${SAVED_ID}/`, "GET", "other-token"), idParams(SAVED_ID));
    },
  },
  {
    name: "waitlist-unavailable", schema: "WaitlistResponse", http: 503,
    run: async () => (await waitlistRoute()).POST(new Request("http://test/api/waitlist", { method: "POST", body: JSON.stringify({ email: "a@example.com" }) })),
  },
  {
    name: "waitlist-invalid-email", schema: "WaitlistResponse", http: 400,
    run: async () => {
      process.env.SUPABASE_URL = "https://example.supabase.co";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
      return (await waitlistRoute()).POST(new Request("http://test/api/waitlist", { method: "POST", body: JSON.stringify({ email: "not-an-email" }) }));
    },
  },
  { name: "get-waitlist", schema: "WaitlistCapabilities", http: 200, run: async () => (await waitlistRoute()).GET() },
  { name: "get-graded", schema: "GradedCatalog", http: 200, run: async () => (await gradedRoute()).GET() },
];

/* -------------------------------------------------------------------- tests */

beforeAll(() => {
  for (const k of ENV_KEYS) saved[k] = process.env[k];
});
afterAll(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

function resetEdges() {
  for (const k of ENV_KEYS) delete process.env[k];
  edge.provider = true;
  edge.analyzer = true;
  edge.chat = modelAnswers("Creatine");
  edge.label = label();
  vi.stubGlobal("fetch", fakeFetch({}));
  // Photo examples run without sign-in; the two sign-in cases switch it back on.
  process.env.SCAN_REQUIRE_SIGN_IN = "0";
}

const ajv = new Ajv({ allErrors: true, strict: false });
const validators = new Map<string, ReturnType<typeof ajv.compile>>();
function validatorFor(name: string) {
  if (!validators.has(name)) {
    const file = path.join(SCHEMAS, `${name}.json`);
    expect(fs.existsSync(file), `${file} missing: run npm run api:schemas`).toBe(true);
    validators.set(name, ajv.compile(JSON.parse(fs.readFileSync(file, "utf8"))));
  }
  return validators.get(name)!;
}

describe("API contract: real route output vs schemas and committed examples", () => {
  for (const c of CASES) {
    it(c.name, async () => {
      resetEdges();
      try {
        const res = await c.run();
        expect(res.status, c.name).toBe(c.http);
        const body = stable(await res.json());
        const validate = validatorFor(c.schema);
        expect(validate(body), JSON.stringify(validate.errors, null, 1)).toBe(true);
        const file = path.join(EXAMPLES, `${c.name}.json`);
        const text = JSON.stringify({ http_status: c.http, schema: c.schema, body }, null, 1) + "\n";
        if (UPDATE) {
          fs.mkdirSync(EXAMPLES, { recursive: true });
          fs.writeFileSync(file, text);
        }
        expect(fs.existsSync(file), `${file} missing: UPDATE_API_EXAMPLES=1 npx vitest run tests/api-contract.test.ts`).toBe(true);
        expect(text, `${c.name} differs from its committed example (a contract change? regenerate and review)`).toBe(fs.readFileSync(file, "utf8"));
      } finally {
        vi.unstubAllGlobals();
      }
    });
  }

  it("every committed example belongs to a case", () => {
    const names = new Set(CASES.map((c) => `${c.name}.json`));
    const files = fs.existsSync(EXAMPLES) ? fs.readdirSync(EXAMPLES).filter((f) => f.endsWith(".json")) : [];
    expect(files.filter((f) => !names.has(f))).toEqual([]);
  });
});
