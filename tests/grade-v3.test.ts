/* Evidence method v3 draft grades in the scan API (lib/analyze/grade-v3.ts; docs/APP.md §4,
 * founder 2026-11-23). The lookup fails closed, the scan says `graded_draft` only with an
 * export, and the committed export never carries a letter without its parts. (The grade
 * card and its tests went with the frontend, 2026-11-30.) */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { gradeProductV3, loadV3Export, V3_DATA_DIR } from "@/lib/analyze/grade-v3";
import { analyzeManual, type ScanDeps } from "@/lib/analyze/scan";

const FIXTURES = path.join(process.cwd(), "tests", "fixtures", "v3");

function offlineDeps(overrides: Partial<ScanDeps> = {}): ScanDeps {
  let t = 0;
  return {
    readLabel: async () => {
      throw new Error("the manual path must never read a label");
    },
    chatJson: null,
    fetch: (async () => new Response(JSON.stringify({ hitCount: 7 }), { status: 200 })) as typeof fetch,
    budgetMs: 55_000,
    now: () => (t += 10),
    ...overrides,
  };
}

const CREATINE = { source: "manual", ingredient: "creatine", form: "creatine_monohydrate", dose: { value: 5, unit: "g" }, servings_per_day: 1 };

describe("gradeProductV3: a lookup that fails closed", () => {
  it("returns the records of the product's form, outcomes sorted", () => {
    const g = gradeProductV3("creatine", "creatine_monohydrate", FIXTURES);
    expect(g?.status).toBe("graded_draft");
    expect(g?.form).toBe("creatine_monohydrate");
    expect(g?.outcomes.map((o) => o.outcome)).toEqual(["memory", "muscle_power"]);
    expect(g?.method.flags.map((f) => f.code)).toContain("method_draft");
  });

  it("an unknown or missing form takes the unspecified entry", () => {
    expect(gradeProductV3("creatine", "creatine_nitrate", FIXTURES)?.form).toBe("creatine_unspecified");
    expect(gradeProductV3("creatine", null, FIXTURES)?.product_rule).toBe("unknown");
  });

  it("no export, a bad id or a wrong schema answers null", () => {
    expect(gradeProductV3("magnesium", "magnesium_oxide", FIXTURES)).toBeNull();
    expect(loadV3Export("../creatine", FIXTURES)).toBeNull();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "v3-"));
    fs.writeFileSync(path.join(dir, "creatine.json"), JSON.stringify({ schema: "v3_grades_export/0", ingredient: "creatine", forms: {} }));
    expect(loadV3Export("creatine", dir)).toBeNull();
    fs.writeFileSync(path.join(dir, "creatine.json"), "{not json");
    expect(loadV3Export("creatine", dir)).toBeNull();
  });
});

describe("scan stage 2", () => {
  it("with an export: status graded_draft and evidence_v3", async () => {
    const out = await analyzeManual(CREATINE, offlineDeps({ gradeV3: (i, f) => gradeProductV3(i, f, FIXTURES) }));
    expect(out.status).toBe("graded_draft");
    expect(out.evidence_v3?.form).toBe("creatine_monohydrate");
    expect(out.compatibility?.evidence_form_fit.status).toBe("exact_form_scored");
  });

  it("without one: not_graded and no evidence_v3", async () => {
    const out = await analyzeManual(CREATINE, offlineDeps({ gradeV3: () => null }));
    expect(out.status).toBe("not_graded");
    expect(out.evidence_v3).toBeUndefined();
  });
});

describe("the committed export", () => {
  const ingredients = fs.existsSync(V3_DATA_DIR) ? fs.readdirSync(V3_DATA_DIR).filter((f) => f.endsWith(".json")) : [];

  it("every letter A-F carries estimate, CI, k and certainty; every ? its reason", () => {
    for (const file of ingredients) {
      const ing = file.replace(/\.json$/, "");
      const doc = loadV3Export(ing);
      expect(doc, file).not.toBeNull();
      for (const entry of Object.values(doc!.forms)) {
        for (const records of Object.values(entry.outcomes)) {
          for (const r of records) {
            if (r.letter && /^[A-F]$/.test(r.letter) && r.status === "complete") {
              expect(r.estimate, `${ing} ${r.node}`).not.toBeNull();
              expect(r.ci).not.toBeNull();
              expect(r.k).toBeGreaterThan(0);
              expect(r.certainty?.level).toBeTruthy();
            }
            if (r.status === "incomplete") expect(r.flags.map((f) => f.code)).toContain("incomplete");
            if (r.label === "not_gradable") expect(r.flags.map((f) => f.code)).toContain("not_gradable");
          }
        }
      }
      expect(doc!.method.flags.map((f) => f.code)).toEqual(expect.arrayContaining(["method_draft", "safety_not_built"]));
    }
  });
});
