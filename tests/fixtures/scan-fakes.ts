/*
 * Canned answers for the scan's edges -- the label read, the model sections, openFDA and
 * Europe PMC -- shared by tests/scan.test.ts and tests/api-contract.test.ts. Zero model
 * calls: the whole scan runs against these.
 */
import { ModelCallError, type ChatJsonFn } from "@/lib/analyze/llm";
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

export const companyFixture = {
  brand: "Testbrand",
  known: true,
  summary: "A sports nutrition brand.",
  founded_year: 2010,
  headquarters_country: "United Kingdom",
  parent_company: null,
  ownership_type: "private",
  third_party_testing: { program: "Informed Sport", status: "claimed" },
  transparency: { coa_published: "unknown" },
  regulatory_history: [{ kind: "recall", year: 2019, summary: "A voluntary recall of one lot.", confidence: "low" }],
  reputation_notes: [],
  business_model: { status: "no_evidence" as const, basis: "sold only through retail and its own website", confidence: "medium" as const },
  confidence: "medium",
  caveats: ["Recall details not confirmed."],
};

export const priorFixture = {
  ingredient: "Magnesium",
  recognised: true,
  summary: "An essential mineral taken for sleep, cramps and migraine prophylaxis.",
  evidence_landscape: { syntheses_exist: "many", note: "Multiple meta-analyses exist." },
  outcomes: [
    {
      outcome: "sleep quality",
      direction: "benefit",
      evidence_strength: "limited",
      effective_daily_dose_low_mg: 200,
      effective_daily_dose_high_mg: 400,
      pooled_effect_recalled: "SMD 0.30 [0.10, 0.50]",
      population: "older adults with insomnia",
      note: "A few small RCTs, heterogeneous.",
      confidence: "medium",
    },
    {
      outcome: "migraine frequency",
      direction: "insufficient",
      evidence_strength: "limited",
      effective_daily_dose_low_mg: null,
      effective_daily_dose_high_mg: null,
      pooled_effect_recalled: null,
      population: null,
      note: "Mixed trials.",
      confidence: "low",
    },
  ],
  form_assessment: { form: "magnesium glycinate", verdict: "well_absorbed", note: "Chelated forms are better tolerated." },
  safety_notes: ["Supplemental magnesium above 350 mg/day can cause diarrhoea."],
  confidence: "medium",
  caveats: [],
};

export const compatFixture = {
  pairs: [
    { a: "Creatine Monohydrate", b: "Beta-Alanine", interaction: "none", severity: "info", mechanism: "", confidence: "high" },
  ],
  form_notes: [],
  overall: "No documented interaction between these actives.",
};

export const literatureWarningsFixture = {
  funding_independence: { status: "no_concern", basis: "Independently funded across multiple countries.", confidence: "medium", notable_funders: [] },
  publication_bias: { status: "unknown", basis: "No specific asymmetry analysis recalled.", confidence: "low", signals: [] },
  caveats: [],
};

export function fakeChatJson(answers: Record<string, unknown>): ChatJsonFn {
  return (async <T,>(request: { purpose: string }) => {
    const value = answers[request.purpose];
    if (value instanceof Error) throw value;
    if (value === undefined) throw new ModelCallError("http", `no fixture for ${request.purpose}`);
    // A fresh object per call, as the real chatJson returns: callers may
    // annotate their copy (company.ts adds registry_corroborated) and a shared
    // fixture would leak that into the next test.
    return { value: structuredClone(value) as T, meta: { text: "", model: "fake-text", backend: "fake", elapsed_s: 0.2, input_tokens: null, output_tokens: null, finish_reason: "stop" } };
  }) as ChatJsonFn;
}

export const openFdaRecord = {
  recall_number: "F-0001-2019",
  reason_for_recall: "Undeclared allergen",
  status: "Terminated",
  classification: "Class II",
  product_description: "Testbrand Creatine 500 g tub",
  recalling_firm: "Testbrand Labs Ltd",
  recall_initiation_date: "20190315",
};

export function fakeFetch(handlers: { openfda?: (url: string) => Response; pmc?: () => Response }): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("https://api.fda.gov/")) {
      return handlers.openfda ? handlers.openfda(url) : new Response(JSON.stringify({ error: { code: "NOT_FOUND" } }), { status: 404 });
    }
    if (url.includes("europepmc")) {
      return handlers.pmc ? handlers.pmc() : new Response(JSON.stringify({ hitCount: 42 }), { status: 200 });
    }
    return new Response("unexpected", { status: 500 });
  }) as typeof fetch;
}
