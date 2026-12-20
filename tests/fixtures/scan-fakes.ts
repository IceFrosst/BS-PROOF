/*
 * Canned label reads for the scan, shared by tests/scan.test.ts and
 * tests/api-contract.test.ts. Zero model calls: the whole scan runs against these.
 */
import type { LabelActive, LabelRead } from "@/lib/analyze/vision";

/** One panel line as a label-v1.4 read returns it. */
export function active(
  name: string,
  compoundMg: number | null,
  unit: string | null,
  formText: string | null,
  ingredientId: string | null = null,
  formId: string | null = null,
): LabelActive {
  return { name, compound_dose_mg: compoundMg, dose_unit_as_printed: unit, form_text: formText, ingredient_vocab_id: ingredientId, form_vocab_id: formId };
}

export function label(overrides: Partial<LabelRead> = {}): LabelRead {
  return {
    ingredient_vocab_id: "creatine",
    ingredient_label_text: "Creatine Monohydrate",
    form_vocab_id: "creatine_monohydrate",
    compound_dose_mg: 5000,
    dose_unit_as_printed: "5 g",
    servings_per_day: 1,
    serving_size_as_printed: "1 scoop (5 g)",
    servings_per_container: 100,
    is_multi_ingredient: false,
    other_actives: [],
    actives: [active("Creatine Monohydrate", 5000, "5 g", "monohydrate", "creatine", "creatine_monohydrate")],
    certifications: ["Informed Sport"],
    manufacturer: "Testbrand Labs Ltd",
    country_of_origin: null,
    warnings_printed: [],
    claims_printed: ["Supports muscle strength"],
    brand: "Testbrand",
    product_name: "Testbrand Creatine",
    is_supplement_label: true,
    confidence: "high",
    unreadable_reason: null,
    evidence_spans: ["Creatine Monohydrate 5 g"],
    _meta: { model: "fake-vision", prompt_version: "label-v1.4", elapsed_s: 0.1, backend: "fake", input_tokens: null, output_tokens: null },
    ...overrides,
  };
}

/** A fetch for anything the test does not fake itself: every call is unexpected (HTTP 500). */
export function fakeFetch(): typeof fetch {
  return (async () => new Response("unexpected", { status: 500 })) as typeof fetch;
}
