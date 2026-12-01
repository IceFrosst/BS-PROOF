/*
 * ONE ANSWER PER INGREDIENT (docs/ui/UPDATES-02.md §3, founder 2026-12-02; docs/API.md
 * `ingredients[]`). Zero model calls: a fake label read and no text model. The grades are the
 * real committed export (data/v3/grades/), looked up by the real gradeProductV3.
 *
 * Pinned:
 *   - a label with a graded, an ungraded and an unsupported active answers each on its own
 *   - a typed scan has exactly one entry, basis user_input
 *   - per-ingredient status follows the GET /api/graded rule (creatine HCl: not graded),
 *     while the top-level answer keeps its old meaning
 *   - ids a model invents are refused, never trusted
 *   - the main active is always present and always agrees with the top-level fields
 */
import { describe, expect, it } from "vitest";

import { gradeProductV3 } from "@/lib/analyze/grade-v3";
import { analyzeManual, analyzeScan, type ScanDeps } from "@/lib/analyze/scan";
import type { LabelRead } from "@/lib/analyze/vision";

import { active, fakeFetch, label } from "./fixtures/scan-fakes";

function deps(read: LabelRead | null = null): ScanDeps {
  let t = 0;
  return {
    readLabel: async () => {
      if (!read) throw new Error("no label in this test");
      return structuredClone(read);
    },
    chatJson: null,
    fetch: fakeFetch({}),
    budgetMs: 55_000,
    now: () => (t += 10),
    gradeV3: (ingredient, form) => gradeProductV3(ingredient, form),
  };
}

const scan = (read: LabelRead) => analyzeScan("aGVsbG8=", "image/jpeg", deps(read));

describe("ingredients[]: a photo label", () => {
  it("answers each active on its own: graded, not graded, not supported", async () => {
    const out = await scan(
      label({
        is_multi_ingredient: true,
        other_actives: ["Magnesium (as magnesium citrate)", "Shilajit extract"],
        actives: [
          active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate"),
          active("Magnesium (as magnesium citrate)", 200, "200 mg", "as magnesium citrate", "magnesium", "magnesium_citrate"),
          active("Shilajit extract", 250, "250 mg", null),
        ],
      }),
    );
    expect(out.status).toBe("graded_draft");
    const [creatine, magnesium, shilajit] = out.ingredients!;
    expect(out.ingredients).toHaveLength(3);

    expect(creatine).toMatchObject({
      ingredient: "creatine",
      ingredient_label: "Creatine",
      form: "creatine_monohydrate",
      form_label: "Creatine monohydrate",
      status: "graded_draft",
      basis: "label",
      primary: true,
      dose: { compound_mg: 5000, unit_as_printed: "5 g" },
    });
    expect(creatine.evidence_v3?.form).toBe("creatine_monohydrate");
    // The primary entry and the top-level answer are the same grades.
    expect(creatine.evidence_v3).toEqual(out.evidence_v3);

    expect(magnesium).toMatchObject({ ingredient: "magnesium", form: "magnesium_citrate", status: "not_graded", primary: false });
    expect(magnesium.evidence_v3).toBeUndefined();
    expect(magnesium.dose.elemental_mg?.basis).toBeDefined();

    expect(shilajit).toEqual({
      ingredient: null,
      ingredient_label: "Shilajit extract",
      form: null,
      form_label: null,
      status: "ingredient_not_supported",
      dose: { compound_mg: 250, unit_as_printed: "250 mg", elemental_mg: null },
      basis: "label",
      primary: false,
    });
  });

  it("grades a second graded ingredient with its own grades", async () => {
    const out = await scan(
      label({
        is_multi_ingredient: true,
        actives: [
          active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate"),
          active("Vitamin D3 (as cholecalciferol)", 0.05, "50 mcg", "as cholecalciferol", "vitamin_d", "vitamin_d3_cholecalciferol"),
        ],
      }),
    );
    const vitaminD = out.ingredients![1];
    expect(vitaminD).toMatchObject({ ingredient: "vitamin_d", form: "vitamin_d3_cholecalciferol", status: "graded_draft", primary: false });
    expect(vitaminD.evidence_v3?.ingredient).toBe("vitamin_d");
    expect(vitaminD.evidence_v3?.method.flags.length).toBeGreaterThan(0);
  });

  it("a form the label does not state gets the ingredient's 'form not stated' grades", async () => {
    const out = await scan(
      label({
        ingredient_vocab_id: "vitamin_d",
        ingredient_label_text: "Vitamin D",
        form_vocab_id: null,
        actives: [active("Vitamin D", 0.025, "25 mcg", null, "vitamin_d", null)],
      }),
    );
    expect(out.ingredients).toHaveLength(1);
    expect(out.ingredients![0]).toMatchObject({ ingredient: "vitamin_d", form: null, form_label: null, status: "graded_draft", primary: true });
    expect(out.ingredients![0].evidence_v3?.form).toBe("vitamin_d_unspecified");
  });

  it("a graded ingredient in a form with no grade of its own is not graded (the /api/graded rule)", async () => {
    const out = await scan(
      label({
        ingredient_label_text: "Creatine HCl",
        form_vocab_id: "creatine_hcl",
        actives: [active("Creatine HCl", 2000, "2 g", "hydrochloride", "creatine", "creatine_hcl")],
      }),
    );
    // The top-level answer keeps its old meaning; the entry says what the screen shows.
    expect(out.status).toBe("graded_draft");
    expect(out.ingredients![0]).toMatchObject({ form: "creatine_hcl", form_label: "Creatine hydrochloride", status: "not_graded" });
    expect(out.ingredients![0].evidence_v3).toBeUndefined();
  });

  it("refuses ids a model invents: unknown ingredient, a form of another ingredient", async () => {
    const out = await scan(
      label({
        is_multi_ingredient: true,
        actives: [
          active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate"),
          active("Vitamin K2 (as MK-7)", 0.1, "100 mcg", "MK-7", "vitamin_k2", "vitamin_k2_mk7"),
          active("Magnesium", 100, "100 mg", null, "magnesium", "creatine_monohydrate"),
        ],
      }),
    );
    expect(out.ingredients![1]).toMatchObject({ ingredient: null, ingredient_label: "Vitamin K2 (as MK-7)", form: null, form_label: "MK-7", status: "ingredient_not_supported" });
    expect(out.ingredients![2]).toMatchObject({ ingredient: "magnesium", form: null, status: "not_graded" });
  });

  it("the main active always takes part, first, even when the panel list leaves it out", async () => {
    const out = await scan(
      label({
        is_multi_ingredient: true,
        actives: [active("Magnesium (as magnesium citrate)", 200, "200 mg", "as magnesium citrate", "magnesium", "magnesium_citrate")],
      }),
    );
    expect(out.ingredients!.map((i) => [i.ingredient, i.primary])).toEqual([
      ["creatine", true],
      ["magnesium", false],
    ]);
    expect(out.ingredients![0]).toMatchObject({ form: "creatine_monohydrate", status: "graded_draft", dose: { compound_mg: 5000, unit_as_printed: "5 g" } });
  });

  it("an older read with no per-active ids still answers: the main one from the main fields", async () => {
    const out = await scan(label({ actives: [active("Creatine Monohydrate", 5000, "5 g", "monohydrate")] }));
    // The active carries no ids, so it cannot be matched to the main one; the main one
    // comes first and the unmatched line follows as printed.
    expect(out.ingredients!.map((i) => [i.ingredient, i.status, i.primary])).toEqual([
      ["creatine", "graded_draft", true],
      [null, "ingredient_not_supported", false],
    ]);
  });

  it("the same vocabulary ingredient and form twice is answered once", async () => {
    const out = await scan(
      label({
        actives: [
          active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate"),
          active("Creapure creatine monohydrate", 1000, "1 g", "monohydrate", "creatine", "creatine_monohydrate"),
        ],
      }),
    );
    expect(out.ingredients).toHaveLength(1);
  });

  it("an unsupported main active still lets a graded one on the same label be graded", async () => {
    const out = await scan(
      label({
        ingredient_vocab_id: null,
        ingredient_label_text: "Shilajit",
        form_vocab_id: null,
        is_multi_ingredient: true,
        actives: [
          active("Shilajit", 500, "500 mg", null),
          active("Vitamin D3", 0.025, "25 mcg", null, "vitamin_d", "vitamin_d3_cholecalciferol"),
        ],
      }),
    );
    expect(out.status).toBe("ingredient_not_supported");
    expect(out.ingredients!.map((i) => [i.ingredient_label, i.status, i.primary])).toEqual([
      ["Shilajit", "ingredient_not_supported", true],
      ["Vitamin D", "graded_draft", false],
    ]);
  });

  it("no supplement label, no ingredients", async () => {
    const out = await scan(label({ is_supplement_label: false }));
    expect(out.status).toBe("not_a_supplement_label");
    expect(out.ingredients).toBeUndefined();
  });

  it("each outcome carries its plain name from the v3 vocabulary", async () => {
    const out = await scan(label());
    const lean = out.ingredients![0].evidence_v3!.outcomes.find((o) => o.outcome === "lean_body_mass");
    expect(lean?.outcome_label).toBe("Lean / fat-free mass");
  });
});

describe("ingredients[]: a typed scan", () => {
  const typed = (body: Record<string, unknown>) => analyzeManual({ source: "manual", ...body }, deps());

  it("has exactly one entry, basis user_input, graded", async () => {
    const out = await typed({ ingredient: "vitamin_d", form: "vitamin_d3_cholecalciferol" });
    expect(out.ingredients).toHaveLength(1);
    expect(out.ingredients![0]).toMatchObject({
      ingredient: "vitamin_d",
      ingredient_label: "Vitamin D",
      form: "vitamin_d3_cholecalciferol",
      status: "graded_draft",
      basis: "user_input",
      primary: true,
      dose: { compound_mg: null, unit_as_printed: null },
    });
    expect(out.ingredients![0].evidence_v3).toEqual(out.evidence_v3);
  });

  it("a typed form without grades of its own is not graded", async () => {
    const out = await typed({ ingredient: "creatine", form: "creatine_hcl" });
    expect(out.ingredients![0]).toMatchObject({ form: "creatine_hcl", status: "not_graded", basis: "user_input" });
  });

  it("a typed ingredient with no export is not graded", async () => {
    const out = await typed({ ingredient: "magnesium", form: "magnesium_citrate" });
    expect(out.status).toBe("not_graded");
    expect(out.ingredients![0]).toMatchObject({ ingredient: "magnesium", status: "not_graded" });
  });

  it("an invalid typed entry has no ingredients", async () => {
    const out = await typed({ ingredient: "creatine", form: "magnesium_oxide" });
    expect(out.status).toBe("manual_input_invalid");
    expect(out.ingredients).toBeUndefined();
  });
});
