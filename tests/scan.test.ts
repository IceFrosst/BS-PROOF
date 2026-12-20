/*
 * THE SCAN ORCHESTRATION, with zero model calls.
 *
 * lib/analyze/scan.ts takes its label read as an injectable dependency, so the whole
 * flow -- label -> identity -> dose -> v3 lookup -> one ScanAnalysisV1 -- runs here
 * against fakes. What is pinned:
 *
 *   - the daily-dose rule (per serving x servings/day) for the scored dose
 *   - the JSON extractor and the label schema refuse what they must
 *   - the answer carries the label read, its basis legend and no removed section
 */
import { describe, expect, it } from "vitest";

import { ModelCallError, extractJson, validateAgainstSchema } from "@/lib/analyze/llm";
import { analyzeScan, scoredDose, type ScanDeps } from "@/lib/analyze/scan";
import { validateLabel } from "@/lib/analyze/vision";

import { label } from "./fixtures/scan-fakes";

function deps(overrides: Partial<ScanDeps> = {}): ScanDeps {
  let t = 0;
  return {
    readLabel: async () => label(),
    providerConfigured: true,
    now: () => (t += 10),
    ...overrides,
  };
}

describe("scored dose", () => {
  it("uses the daily dose when servings per day are printed, per serving otherwise", () => {
    expect(scoredDose(3000, 2)).toEqual({ dose: 6000, basis: "daily" });
    expect(scoredDose(3000, null)).toEqual({ dose: 3000, basis: "per_serving" });
    expect(scoredDose(null, 2)).toEqual({ dose: null, basis: "none" });
  });
});

describe("model boundary helpers", () => {
  it("forgives a markdown fence and refuses non-objects", () => {
    expect(extractJson('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(() => extractJson("no json here")).toThrow(ModelCallError);
    expect(() => extractJson("[1,2]")).toThrow(ModelCallError);
  });

  it("validates against a schema, dropping unknown keys but refusing wrong types", () => {
    const { _meta, ...read } = label();
    void _meta;
    const ok = validateAgainstSchema({ ...read, note: "extra" }, "label.json");
    expect("note" in ok).toBe(false);
    expect(() => validateAgainstSchema({ ...read, compound_dose_mg: "5000" }, "label.json")).toThrow(ModelCallError);
  });

  it("a label read with the v1.1 whole-panel fields validates, and legacy nulls default", () => {
    const read = validateLabel({
      ingredient_vocab_id: "creatine",
      form_vocab_id: "creatine_monohydrate",
      compound_dose_mg: 5000,
      is_multi_ingredient: false,
      confidence: "high",
      evidence_spans: ["Creatine Monohydrate 5 g"],
      other_actives: null,
      actives: ["Creatine Monohydrate"],
      certifications: null,
    });
    expect(read.actives).toEqual([{ name: "Creatine Monohydrate", compound_dose_mg: null, dose_unit_as_printed: null, form_text: null, ingredient_vocab_id: null, form_vocab_id: null }]);
    expect(read.certifications).toEqual([]);
    expect(read.other_actives).toEqual([]);
  });
});

describe("analyzeScan end to end (fakes only)", () => {
  it("returns the label read, the product and its basis legend, and nothing model-written besides the read", async () => {
    const ok = await analyzeScan("aW1n", "image/png", deps());
    expect(ok.schema_version).toBe("ScanAnalysisV1");
    expect(ok.label?.brand).toBe("Testbrand");
    expect(ok.status).toBe("not_graded");
    expect(ok.product?.scored_dose_basis).toBe("daily");
    expect(Object.keys(ok.basis_legend)).toEqual(["evidence_run", "label", "user_input"]);
    expect(ok.meta.prompt_versions).toEqual({ label: "label-v1.4" });
    expect(Object.keys(ok.meta.stages)).toEqual(["label"]);
    for (const key of ["evidence_prior", "compatibility", "company", "literature_warnings", "census", "queue"]) {
      expect(key in ok, key).toBe(false);
    }
  });

  it("an unsupported ingredient ends in ingredient_not_supported with the supported list", async () => {
    const out = await analyzeScan(
      "aW1n",
      "image/png",
      deps({ readLabel: async () => label({ ingredient_vocab_id: null, ingredient_label_text: "Shilajit", form_vocab_id: null }) }),
    );
    expect(out.status).toBe("ingredient_not_supported");
    expect(out.ingredient_label_text).toBe("Shilajit");
    expect(out.supported_ingredients).toContain("creatine");
  });

  it("grading is not active without an export: a supported product carries no score, rows or grade", async () => {
    const out = await analyzeScan("aW1n", "image/png", deps());
    expect(out.status).toBe("not_graded");
    for (const key of ["evidence", "evidence_v2", "ledger_audit", "dose_effectiveness", "evidence_v3"]) expect(key in out, key).toBe(false);
  });

  it("a non-label image stops after the read", async () => {
    const out = await analyzeScan("aW1n", "image/png", deps({ readLabel: async () => label({ is_supplement_label: false }) }));
    expect(out.status).toBe("not_a_supplement_label");
    expect(out.product).toBeUndefined();
  });
});
