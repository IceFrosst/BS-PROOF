/*
 * Evidence method v3 grades for a SCANNED product: a pure LOOKUP into the export that
 * `python -m v3.export` writes (data/v3/grades/<ingredient>.json, docs/V3.md §13).
 *
 * No grade maths runs here. Python is canonical and has already re-graded every stored
 * grade for every form id of the ingredient (v3/product.py) and attached its readiness
 * flags (v3/readiness.py); this file only picks the records for (ingredient, form).
 *
 * DRAFT DISPLAY (founder 2026-11-23, vocab/v3/display.json display.policy): v3 is shown
 * before it is validated, so every answer carries the method flags, and an incomplete
 * grade shows "?" with the letter it would have if every missing part counted against it.
 *
 * FAILS CLOSED: an ingredient without an export, or an unreadable or unexpected file,
 * answers null and the scan stays `not_graded`.
 */
import fs from "node:fs";
import path from "node:path";

export const V3_EXPORT_SCHEMA = "v3_grades_export/1";

export type FlagLevel = "info" | "warning" | "caution";
export interface V3Flag {
  code: string;
  level: FlagLevel;
  text: string;
}

export interface V3Record {
  node: string;
  letter: string | null;
  label: string | null;
  status: string;
  cautious_letter: string | null;
  category: string | null;
  certainty: {
    level: string | null;
    changes: Array<[string, number | string, string]>;
    not_assessed: Array<[string, string]>;
    notes: Array<[string, string]>;
  } | null;
  estimate: number | null;
  ci: [number, number] | null;
  scale: { kind: string; unit: string | null; half: number; full: number; harm: number; source: string } | null;
  k: number | null;
  n: number | null;
  effect_as_printed: {
    type: string | null;
    estimate: number | null;
    ci: [number | null, number | null];
    unit: string | null;
    outcome_text: string | null;
    quote: string | null;
  } | null;
  index_review: string | null;
  concordance: Array<{ review: string; estimate: number | null; ci: [number | null, number | null]; effect_type: string | null }>;
  form: { product_form: string | null; product_rule: string; evidence_rule: string; effective_rule: string } | null;
  record_flags: string[];
  flags: V3Flag[];
  ruleset: string | null;
}

export interface V3Node {
  id: string;
  sex?: string;
  training?: string;
  age?: [number | null, number | null];
  health?: string;
  nutrient_status?: string;
  outcomes?: string[];
}

export interface V3Export {
  schema: string;
  ingredient: string;
  method: {
    name: string;
    status: string;
    display: { mode: string; incomplete: string };
    run_id: string;
    run_file: string;
    as_of: string | null;
    ruleset: string | null;
    flags: V3Flag[];
  };
  nodes: Record<string, V3Node>;
  reviews: Record<string, { title: string | null; search_date: string | null; text_tier: string | null }>;
  forms: Record<string, { product_rule: string; outcomes: Record<string, V3Record[]> }>;
}

/** What a scan carries: the records for this product's form, grouped by outcome. */
export interface EvidenceV3Section {
  status: "graded_draft";
  ingredient: string;
  form: string;
  product_rule: string;
  method: V3Export["method"];
  nodes: V3Export["nodes"];
  reviews: V3Export["reviews"];
  /** `outcome_label`: the signed plain name from vocab/v3/outcomes.json ("Lean / fat-free mass"); the id, humanised, when the vocabulary has none. */
  outcomes: Array<{ outcome: string; outcome_label: string; records: V3Record[] }>;
}

export const V3_DATA_DIR = path.join(process.cwd(), "data", "v3", "grades");
const V3_OUTCOMES_FILE = path.join(process.cwd(), "vocab", "v3", "outcomes.json");

let outcomeLabels: Record<string, string> | null = null;

/** The outcome's plain name (vocab/v3/outcomes.json `items[id].value.label`), else the id humanised. */
export function outcomeLabel(id: string): string {
  if (!outcomeLabels) {
    try {
      const doc = JSON.parse(fs.readFileSync(V3_OUTCOMES_FILE, "utf8")) as { items?: Record<string, { value?: { label?: unknown } }> };
      outcomeLabels = Object.fromEntries(
        Object.entries(doc.items ?? {})
          .filter(([, item]) => typeof item.value?.label === "string")
          .map(([key, item]) => [key, item.value!.label as string]),
      );
    } catch {
      outcomeLabels = {};
    }
  }
  const words = id.replace(/_/g, " ").trim();
  return outcomeLabels[id] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

/** The export for an ingredient, or null (missing, unreadable, wrong schema). */
export function loadV3Export(ingredient: string, dir: string = V3_DATA_DIR): V3Export | null {
  if (!/^[a-z0-9_]+$/.test(ingredient)) return null;
  try {
    const doc = JSON.parse(fs.readFileSync(path.join(dir, `${ingredient}.json`), "utf8")) as V3Export;
    if (doc?.schema !== V3_EXPORT_SCHEMA || doc.ingredient !== ingredient || !doc.forms) return null;
    return doc;
  } catch {
    return null;
  }
}

/**
 * The v3 grades for a product. A null or unknown form takes the ingredient's
 * "<ingredient>_unspecified" entry when the export has one (its grades say the form
 * is not assessed); otherwise null.
 */
export function gradeProductV3(ingredient: string, formId: string | null, dir: string = V3_DATA_DIR): EvidenceV3Section | null {
  const doc = loadV3Export(ingredient, dir);
  if (!doc) return null;
  const key = formId && doc.forms[formId] ? formId : `${ingredient}_unspecified`;
  const entry = doc.forms[key];
  if (!entry) return null;
  return {
    status: "graded_draft",
    ingredient,
    form: key,
    product_rule: entry.product_rule,
    method: doc.method,
    nodes: doc.nodes,
    reviews: doc.reviews,
    outcomes: Object.keys(entry.outcomes)
      .sort()
      .map((outcome) => ({ outcome, outcome_label: outcomeLabel(outcome), records: entry.outcomes[outcome] })),
  };
}
