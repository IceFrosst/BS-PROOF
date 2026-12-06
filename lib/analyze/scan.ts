/*
 * THE SCAN ORCHESTRATOR: one label image -> one ScanAnalysisV1.
 *                        or, since 2026-09-15, one TYPED product -> the same.
 *
 * Stages, in dependency order (docs/APP.md §3 has the diagram):
 *
 *   0  label read            vision model     -> what is PRINTED          [MODEL]
 *      -- or --
 *   0' manual entry          deterministic    -> what the user TYPED (no model)
 *   1  identity + dose       deterministic    -> ingredient, form, elemental mg
 *   2  evidence grade        v3 DRAFT lookup  -> status `graded_draft` (see below)
 *   2b evidence ORIENTATION  model            -> what the literature says    [MODEL]
 *   4  form & compatibility  curated + model  -> cited interactions + fill-in   [MODEL]
 *   5  company background    label + registry + model                         [MODEL]
 *
 * EVIDENCE GRADES ARE A v3 DRAFT (founder 2026-11-23, docs/APP.md §4). Stage 2
 * looks the product's form up in the evidence method v3 export
 * (lib/analyze/grade-v3.ts; data/v3/grades/, written by `python -m v3.export`):
 * an ingredient with an export ends in status `graded_draft` and carries
 * `evidence_v3`, every record with its readiness flags and the method flags
 * (draft, not validated, AI-read, safety not assessed). Any other ingredient
 * ends in `not_graded`. Evidence method v2 (grade-v2.ts) stays built and NOT
 * called until v3 passes its validation (docs/V3.md §6).
 *
 * Stage 0 (or 0') gates everything. Stages 2b, 4 and 5 run IN PARALLEL after
 * stage 1 and each degrades to `unavailable` on its own.
 *
 * ONE POST-LABEL PATH. `analyzeFromLabel` is everything after the product
 * facts are known; `analyzeScan` (photo) and `analyzeManual` (typed) both call
 * it. Two copies of stages 1-5 is how a photo and a typed entry of the same
 * product would drift apart, so there is one.
 *
 * SOURCE AND BASIS ARE PART OF THE ANSWER. Every analysis carries
 * `source: "photo" | "manual"`. A photo's facts are basis `label` (as printed,
 * with the vision read's confidence and quoted spans). A typed entry's facts
 * are basis `user_input`: no read confidence, no spans, no vision model, and a
 * standing caveat that nothing verified the product contains what was typed.
 * The UI keys off `source` so typed data can never be typeset as a label read.
 *
 * EVERY SUPPLEMENT GETS AN ANSWER (founder 2026-09-08). Stage 2b asks the
 * model what the literature says, rendered as a clearly-marked ESTIMATE with no
 * score. It runs for ingredients outside the vocabulary too, so a shilajit tub
 * still gets an orientation, a compatibility read and a company background.
 *
 * TIME BUDGET. The route allows 60 s. The vision read takes 10-20 s on DeepSeek
 * (measured 2026-08-24). Whatever remains, minus a safety margin, is the
 * ceiling for the two text calls; below MIN_MODEL_BUDGET_MS they are skipped
 * with `reason: time budget` rather than started and killed.
 *
 * EVERY SECTION CARRIES ITS BASIS. `label` (as printed), `user_input` (typed),
 * `registry` (openFDA), `curated_table` (cited), `model_prior` (the model's
 * own knowledge, unverified). The UI renders the badge next to each block, and
 * the legend explains the ranking. A model-prior sentence never becomes a number.
 *
 * Dependencies are injectable so the whole orchestration is unit-tested with a
 * fake label read, a fake model and a fake fetch -- zero model calls in tests.
 */
import { catalogForm, catalogIngredient } from "./catalog";
import { census, enqueue } from "./census";
import { companySection, type CompanySection } from "./company";
import {
  compatibilitySection,
  type Basis,
  type CompatibilitySection,
  type EvidenceFormFit,
} from "./compatibility";
import { evidencePriorSection, type EvidencePriorSection } from "./evidence-prior";
import { countsAsGraded } from "./graded";
import { gradeProductV3, type EvidenceV3Section } from "./grade-v3";
import { literatureWarningsSection, type LiteratureWarningsSection } from "./literature-warnings";
import { chatJson, providerConfigured, type ChatJsonFn } from "./llm";
import type { AppVersionInfo, HistoryNote, ScanHistoryOutcome } from "@/lib/scan-history/store";
import { checkManualDose, checkServingsPerDay, type ManualDoseUnit } from "./manual-dose";
import { readLabel, type LabelActive, type LabelMediaType, type LabelRead } from "./vision";
import { elementalDoseRangeMg, ingredientIds, resolveIngredientForm, type ElementalRange } from "./vocab";

type Json = Record<string, unknown>;

export const SCAN_SCHEMA_VERSION = "ScanAnalysisV1";

/** Below this much remaining budget, a text model call is skipped, not started. */
const MIN_MODEL_BUDGET_MS = 6_000;
const SAFETY_MARGIN_MS = 4_000;
const MAX_TEXT_CALL_MS = 25_000;
const REGISTRY_TIMEOUT_MS = 8_000;

export interface ScanDeps {
  readLabel: (imageBase64: string, mediaType: LabelMediaType) => Promise<LabelRead>;
  chatJson: ChatJsonFn | null;
  fetch: typeof fetch;
  /** Total wall clock the caller can spend, in ms. */
  budgetMs: number;
  now: () => number;
  /** Stage 2: the v3 draft grades for (ingredient, form), or null. Absent = not graded. */
  gradeV3?: (ingredient: string, formId: string | null) => EvidenceV3Section | null;
}

export function defaultDeps(): ScanDeps {
  return {
    readLabel,
    chatJson: providerConfigured() ? chatJson : null,
    fetch,
    budgetMs: 55_000,
    now: Date.now,
    gradeV3: (ingredient, formId) => gradeProductV3(ingredient, formId),
  };
}

/** The daily dose to compare, and why: per serving × servings a day when both are known. */
export function scoredDose(perServing: number | null, servingsPerDay: number | null): {
  dose: number | null;
  basis: "daily" | "per_serving" | "none";
} {
  if (perServing === null) return { dose: null, basis: "none" };
  if (servingsPerDay !== null && servingsPerDay > 0) {
    return { dose: Math.round(perServing * servingsPerDay * 1000) / 1000, basis: "daily" };
  }
  return { dose: perServing, basis: "per_serving" };
}

export const BASIS_LEGEND: Record<Basis, { label: string; means: string; rank: number }> = {
  evidence_run: {
    label: "Evidence run",
    means: "Graded by code from published systematic reviews read by AI, with quoted provenance. A draft: not yet validated.",
    rank: 1,
  },
  registry: {
    label: "Public registry",
    means: "A dated public record (FDA enforcement reports via openFDA).",
    rank: 2,
  },
  curated_table: {
    label: "Curated & cited",
    means: "A maintained table where every entry cites a regulator fact sheet or a position stand.",
    rank: 3,
  },
  label: {
    label: "As printed",
    means: "Read off the label. A claim the product makes about itself, not a verification.",
    rank: 4,
  },
  user_input: {
    label: "Typed by you",
    means: "Entered by hand, not read from a label. Nothing here checked that the product contains what was typed.",
    rank: 5,
  },
  model_prior: {
    label: "Model knowledge",
    means: "What the model recalls from training data. Unverified; shown for orientation only and never scored.",
    rank: 6,
  },
};

export type ScanSource = "photo" | "manual";

/**
 * What stages 1-5 need to know about the product. A `LabelRead` satisfies this
 * structurally (it is a superset); a manual entry is built into it with every
 * photo-only field empty rather than guessed.
 */
export interface ProductFacts {
  ingredient_vocab_id: string | null;
  ingredient_label_text: string | null;
  form_vocab_id: string | null;
  compound_dose_mg: number | null;
  servings_per_day: number | null;
  is_multi_ingredient: boolean;
  other_actives: string[];
  actives: LabelActive[];
  certifications: string[];
  manufacturer: string | null;
  country_of_origin: string | null;
  brand: string | null;
  product_name: string | null;
}

/** What the user typed, echoed back under its own basis. */
export interface ManualEntry {
  basis: "user_input";
  ingredient: string;
  ingredient_label: string;
  form: string;
  form_label: string;
  dose_per_serving: { value: number; unit: ManualDoseUnit; mg: number } | null;
  servings_per_day: number | null;
}

/**
 * Every status a ScanAnalysis can end in (docs/API.md). `pending` only while a run is
 * being built; `analyzer_failed` is set by the route when the analysis throws (HTTP 500).
 */
export type ScanStatus =
  | "pending"
  | "graded_draft"
  | "not_graded"
  | "ingredient_not_supported"
  | "not_a_supplement_label"
  | "label_unreadable"
  | "manual_input_invalid"
  | "analyzer_failed";

/**
 * ONE ANSWER PER INGREDIENT (UI checkpoint 2, docs/ui/UPDATES-02.md §3, founder 2026-12-02).
 * One entry per active on the label, in panel order (a typed scan has exactly one). Additive:
 * the top-level fields keep describing the main active, which is the entry with
 * `primary: true`.
 *
 * `status` is per ingredient: `graded_draft` only when the grades looked up for its form hold
 * at least one record that counts as graded (a letter, or "?" with a partial rating: the
 * GET /api/graded rule, `countsAsGraded`); a supported ingredient otherwise is `not_graded`
 * and carries no `evidence_v3`; an ingredient outside the vocabulary is
 * `ingredient_not_supported`. A form the label does not state is looked up as the
 * ingredient's "form not stated" grades, exactly like the top-level `evidence_v3`.
 */
export interface IngredientResult {
  /** Vocabulary ingredient id, or null when the active is outside the vocabulary. */
  ingredient: string | null;
  /** The catalog's label for a vocabulary ingredient; otherwise the name as printed. */
  ingredient_label: string;
  /** Vocabulary form id of that ingredient, or null (not stated, unreadable, or unsupported ingredient). */
  form: string | null;
  /** The catalog's label for `form`; otherwise the form as printed; null when neither exists. */
  form_label: string | null;
  status: "graded_draft" | "not_graded" | "ingredient_not_supported";
  /** This ingredient's own draft grades; present only when `status` is `graded_draft`. */
  evidence_v3?: EvidenceV3Section;
  /** Per serving: the compound as printed (or typed) and, for a vocabulary ingredient, the active (elemental) range. */
  dose: { compound_mg: number | null; unit_as_printed: string | null; elemental_mg: ElementalRange | null };
  basis: "label" | "user_input";
  /** The main active: the one the top-level `product`, `evidence_v3` and `status` describe. */
  primary: boolean;
}

export interface ScanAnalysis {
  schema_version: typeof SCAN_SCHEMA_VERSION;
  analyzed_at: string;
  /** Where the product facts came from. Photo = a vision read; manual = typed. */
  source: ScanSource;
  status: ScanStatus;
  error?: string;
  /** Present on the photo path only. */
  label?: LabelRead;
  /** Present on the manual path only. Never a LabelRead: no confidence, no spans. */
  input?: ManualEntry;
  product?: {
    ingredient: string;
    form: string | null;
    compound_dose_mg: number | null;
    elemental_dose_mg: { low: number | null; high: number | null; basis: string };
    servings_per_day: number | null;
    scored_dose_mg: number | null;
    scored_dose_basis: "daily" | "per_serving" | "none";
    is_multi_ingredient: boolean;
    other_actives: string[];
  };
  /** Stage 2: evidence method v3 draft grades (lib/analyze/grade-v3.ts); absent when not graded. */
  evidence_v3?: EvidenceV3Section;
  /** Every active on the label (or the one typed), each with its own status and grades. See IngredientResult. */
  ingredients?: IngredientResult[];
  /** Stage 2b: the model's orientation on the literature, unverified. */
  evidence_prior?: EvidencePriorSection;
  compatibility?: CompatibilitySection;
  company?: CompanySection;
  /**
   * Model-decided disclosures about the LITERATURE behind this ingredient --
   * funding independence and publication bias (founder 2026-09-16, "decided
   * by the system prompt", same as the MLM disclosure). Runs for every scan
   * (scored, not-scored and ingredient-not-supported), degrades on its own,
   * and never enters a grade. See lib/analyze/literature-warnings.ts.
   */
  literature_warnings?: LiteratureWarningsSection;
  census?: Json;
  queue?: Json;
  caveats?: Array<{ code: string; text: string }>;
  ingredient_label_text?: string | null;
  supported_ingredients?: string[];
  basis_legend: typeof BASIS_LEGEND;
  /**
   * Durable scan-run history (added by app/api/scan/route.ts AFTER this
   * object is built -- analyzeScan/analyzeManual never set these three
   * fields themselves). `run_id` is generated before analysis starts;
   * `app_version` is this deployment's exact release identity; `persistence`
   * says honestly whether the run (and, for a photo, its image) was durably
   * stored -- never "stored" when it was not. See lib/scan-history/store.ts.
   */
  run_id?: string;
  app_version?: AppVersionInfo;
  persistence?: ScanHistoryOutcome;
  /** Whether this answer is in the signed-in person's History (added by the route, 2026-12-06). */
  history?: HistoryNote;
  meta: {
    timing_s: number;
    stages: Record<string, number | null>;
    provider_configured: boolean;
    models: { vision: string | null; text: string | null };
    prompt_versions: Record<string, string>;
  };
}

function stamp(): string {
  return new Date().toISOString().replace(/\.\d+Z$/, "Z");
}

function seconds(ms: number): number {
  return Math.round(ms / 10) / 100;
}

/** One analysis in flight: its clock, its stage timings and the answer being built. */
export interface ScanRun {
  source: ScanSource;
  deps: ScanDeps;
  t0: number;
  stages: Record<string, number | null>;
  out: ScanAnalysis;
  finish: (status: ScanStatus) => ScanAnalysis;
}

export function startRun(source: ScanSource, deps: ScanDeps): ScanRun {
  const t0 = deps.now();
  const stages: Record<string, number | null> = {
    label: null,
    evidence_prior: null,
    compatibility: null,
    company: null,
    literature_warnings: null,
  };
  const out: ScanAnalysis = {
    schema_version: SCAN_SCHEMA_VERSION,
    analyzed_at: stamp(),
    source,
    status: "pending",
    basis_legend: BASIS_LEGEND,
    meta: {
      timing_s: 0,
      stages,
      provider_configured: Boolean(deps.chatJson),
      models: { vision: null, text: null },
      prompt_versions: {},
    },
  };
  const finish = (status: ScanStatus): ScanAnalysis => {
    out.status = status;
    out.meta.timing_s = seconds(deps.now() - t0);
    return out;
  };
  return { source, deps, t0, stages, out, finish };
}

/* -------------------------------------------------------------------------- */
/*  Photo path: stage 0 is the vision read                                     */
/* -------------------------------------------------------------------------- */

export async function analyzeScan(
  imageBase64: string,
  mediaType: LabelMediaType,
  deps: ScanDeps = defaultDeps(),
): Promise<ScanAnalysis> {
  const run = startRun("photo", deps);
  const { out, stages } = run;

  // ---- stage 0: label -----------------------------------------------------
  let label: LabelRead;
  const tLabel = deps.now();
  try {
    label = await deps.readLabel(imageBase64, mediaType);
  } catch (err) {
    out.error = err instanceof Error ? err.message : String(err);
    stages.label = seconds(deps.now() - tLabel);
    return run.finish("label_unreadable");
  }
  stages.label = seconds(deps.now() - tLabel);
  out.label = label;
  out.meta.models.vision = label._meta?.model ?? null;
  out.meta.prompt_versions.label = label._meta?.prompt_version ?? "unknown";

  if (!label.is_supplement_label) return run.finish("not_a_supplement_label");

  return analyzeFromLabel(label, run);
}

/* -------------------------------------------------------------------------- */
/*  Manual path: stage 0' is validation of what was typed                      */
/* -------------------------------------------------------------------------- */

export type ManualValidation = { ok: true; entry: ManualEntry; facts: ProductFacts } | { ok: false; error: string };

/**
 * Turn a typed entry into product facts, or refuse with a reason. Everything is
 * checked against the vocabulary: the ingredient must exist, the form must
 * belong to it, the dose must be a positive number in mg, g or mcg under the
 * form's sanity ceiling, servings/day must be a positive whole number under
 * its own ceiling (both in `manual-dose.ts`, shared with the client form, and
 * neither a scoring constant), and an ingredient dosed in CFU takes no mass
 * dose at all (a probiotic count is not a milligram and this path does not
 * pretend otherwise).
 */
export function validateManualInput(input: unknown): ManualValidation {
  if (!input || typeof input !== "object") return { ok: false, error: "Expected a JSON object." };
  const body = input as Record<string, unknown>;

  const ingredientId = typeof body.ingredient === "string" ? body.ingredient.trim() : "";
  const ingredient = ingredientId ? catalogIngredient(ingredientId) : null;
  if (!ingredient) return { ok: false, error: "Pick an ingredient from the catalog." };

  const formId = typeof body.form === "string" ? body.form.trim() : "";
  const form = formId ? catalogForm(ingredient.id, formId) : null;
  if (!form) return { ok: false, error: `Pick a form of ${ingredient.label} from the catalog.` };

  let dose: ManualEntry["dose_per_serving"] = null;
  if (body.dose !== null && body.dose !== undefined) {
    if (typeof body.dose !== "object") return { ok: false, error: "The dose must be an object with a value and a unit." };
    const d = body.dose as Record<string, unknown>;
    const checked = checkManualDose(d.value, d.unit);
    if (!checked.ok) return { ok: false, error: checked.error };
    if (ingredient.dose_basis_kind === "cfu") {
      return { ok: false, error: `${ingredient.label} is dosed in CFU, which is a count, not a mass. Leave the dose empty.` };
    }
    dose = { value: d.value as number, unit: d.unit as ManualDoseUnit, mg: checked.mg };
  }

  let servings: number | null = null;
  if (body.servings_per_day !== null && body.servings_per_day !== undefined) {
    const checked = checkServingsPerDay(body.servings_per_day);
    if (!checked.ok) return { ok: false, error: checked.error };
    servings = checked.servings;
  }

  const entry: ManualEntry = {
    basis: "user_input",
    ingredient: ingredient.id,
    ingredient_label: ingredient.label,
    form: form.id,
    form_label: form.label,
    dose_per_serving: dose,
    servings_per_day: servings,
  };
  const facts: ProductFacts = {
    ingredient_vocab_id: ingredient.id,
    ingredient_label_text: ingredient.label,
    form_vocab_id: form.id,
    compound_dose_mg: dose?.mg ?? null,
    servings_per_day: servings,
    // Nothing else was typed, so nothing else is claimed. Empty, not guessed.
    is_multi_ingredient: false,
    other_actives: [],
    actives: [],
    certifications: [],
    manufacturer: null,
    country_of_origin: null,
    brand: null,
    product_name: null,
  };
  return { ok: true, entry, facts };
}

export async function analyzeManual(input: unknown, deps: ScanDeps = defaultDeps()): Promise<ScanAnalysis> {
  const run = startRun("manual", deps);
  const checked = validateManualInput(input);
  if (!checked.ok) {
    run.out.error = checked.error;
    return run.finish("manual_input_invalid");
  }
  run.out.input = checked.entry;
  // No label stage ran, so its timing stays null — `0` would claim a read
  // that took no time rather than a read that never happened.
  return analyzeFromLabel(checked.facts, run);
}

/* -------------------------------------------------------------------------- */
/*  Stage 2, per ingredient                                                    */
/* -------------------------------------------------------------------------- */

/** A vocabulary (ingredient, form) pair from a model or a typed entry, checked: unknown ids become null. */
function checkedIds(ingredientId: string | null, formId: string | null): { ingredient: string | null; form: string | null } {
  const resolved = resolveIngredientForm(ingredientId, formId);
  const ingredient = resolved.ingredient && catalogIngredient(resolved.ingredient) ? resolved.ingredient : null;
  const form = ingredient && resolved.form && catalogForm(ingredient, resolved.form) ? resolved.form : null;
  return { ingredient, form };
}

function sameName(a: string | null | undefined, b: string | null | undefined): boolean {
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return Boolean(a && b && norm(a) === norm(b));
}

/**
 * The per-ingredient answer (IngredientResult). `mainIngredient` / `mainForm` are the
 * already-resolved main active (null ingredient = outside the vocabulary).
 */
export function ingredientResults(
  label: ProductFacts & { dose_unit_as_printed?: string | null },
  mainIngredient: string | null,
  mainForm: string | null,
  typed: boolean,
  deps: Pick<ScanDeps, "gradeV3">,
): IngredientResult[] {
  const basis = typed ? "user_input" : "label";
  const entry = (
    ingredient: string | null,
    form: string | null,
    printedName: string,
    printedForm: string | null,
    compoundMg: number | null,
    unit: string | null,
    primary: boolean,
  ): IngredientResult => {
    const dose = {
      compound_mg: compoundMg,
      unit_as_printed: unit,
      elemental_mg: ingredient ? elementalDoseRangeMg(ingredient, form, compoundMg) : null,
    };
    if (!ingredient) {
      return { ingredient: null, ingredient_label: printedName, form: null, form_label: printedForm, status: "ingredient_not_supported", dose, basis, primary };
    }
    const catalog = catalogIngredient(ingredient)!;
    const formLabel = form ? catalogForm(ingredient, form)!.label : printedForm;
    const grades = deps.gradeV3 ? deps.gradeV3(ingredient, form) : null;
    const graded = Boolean(grades && grades.outcomes.some((o) => o.records.some(countsAsGraded)));
    return {
      ingredient,
      ingredient_label: catalog.label,
      form,
      form_label: formLabel,
      status: graded ? "graded_draft" : "not_graded",
      ...(graded ? { evidence_v3: grades! } : {}),
      dose,
      basis,
      primary,
    };
  };

  const mainName = label.ingredient_label_text ?? label.ingredient_vocab_id ?? "Unknown ingredient";
  const mainEntry = (printedForm: string | null) =>
    entry(mainIngredient, mainForm, mainName, printedForm, label.compound_dose_mg, label.dose_unit_as_printed ?? null, true);

  // A typed scan names one product, so it has exactly one entry.
  if (typed) return [mainEntry(null)];

  const out: IngredientResult[] = [];
  let primaryFound = false;
  const seen = new Set<string>();
  for (const active of label.actives ?? []) {
    const ids = checkedIds(active.ingredient_vocab_id ?? null, active.form_vocab_id ?? null);
    // The main active is the first panel entry naming the main ingredient (by id, or by
    // printed name when it is outside the vocabulary). It takes the main fields, so the
    // entry and the top-level answer can never disagree.
    const isMain =
      !primaryFound &&
      (mainIngredient ? ids.ingredient === mainIngredient : ids.ingredient === null && sameName(active.name, label.ingredient_label_text));
    if (isMain) {
      primaryFound = true;
      seen.add(`${mainIngredient}|${mainForm}`);
      out.push(entry(mainIngredient, mainForm, active.name, active.form_text, label.compound_dose_mg, label.dose_unit_as_printed ?? active.dose_unit_as_printed, true));
      continue;
    }
    // The same vocabulary ingredient and form twice would be the same grades twice.
    if (ids.ingredient) {
      const key = `${ids.ingredient}|${ids.form}`;
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(entry(ids.ingredient, ids.form, active.name, active.form_text, active.compound_dose_mg, active.dose_unit_as_printed, false));
  }
  // The read named a main active that its own panel list left out: it still takes part, first.
  if (!primaryFound) out.unshift(mainEntry(null));
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Stages 1-5: shared by both paths                                           */
/* -------------------------------------------------------------------------- */

export async function analyzeFromLabel(label: ProductFacts, run: ScanRun): Promise<ScanAnalysis> {
  const { deps, t0, stages, out, source } = run;
  const typed = source === "manual";

  // ---- stage 1: identity + dose ------------------------------------------
  const resolved = resolveIngredientForm(label.ingredient_vocab_id, label.form_vocab_id);
  const ingredient =
    resolved.ingredient && ingredientIds().includes(resolved.ingredient) ? resolved.ingredient : null;
  const formId = resolved.form;

  // ---- stage 2 (per ingredient): one answer per active, before any early return --
  out.ingredients = ingredientResults(label, ingredient, formId, typed, deps);

  // Company and compatibility do not need a supported ingredient, so they run
  // even for an unsupported one -- the buyer still learns about the brand.
  const remaining = () => deps.budgetMs - (deps.now() - t0) - SAFETY_MARGIN_MS;
  const modelBudget = Math.min(MAX_TEXT_CALL_MS, remaining());
  const allowModel = modelBudget >= MIN_MODEL_BUDGET_MS;

  const companyPromise = (async () => {
    const t = deps.now();
    const section = await companySection(
      {
        brand: label.brand,
        manufacturer: label.manufacturer,
        product_name: label.product_name,
        certifications: label.certifications ?? [],
        country_of_origin: label.country_of_origin,
      },
      { chatJson: deps.chatJson, fetch: deps.fetch, timeoutMs: Math.max(1000, Math.min(modelBudget, REGISTRY_TIMEOUT_MS * 3)), allowModel },
    );
    stages.company = seconds(deps.now() - t);
    return section;
  })();

  // An ingredient outside the vocabulary has no elemental conversion, no
  // scorer and no curated form ladder -- but it still has a literature, a
  // combination and a manufacturer, so it gets stages 2b, 4 and 5 rather than
  // a dead end (founder 2026-09-08). The manual path cannot reach here: its
  // ingredient is validated against the catalog first.
  if (!ingredient) {
    const printedName = label.ingredient_label_text ?? label.ingredient_vocab_id ?? "this ingredient";
    const asPrinted = scoredDose(label.compound_dose_mg, label.servings_per_day);
    const tPrior = deps.now();
    const tLiteratureWarnings = deps.now();
    const [prior, compat, company, literatureWarnings] = await Promise.all([
      evidencePriorSection(
        {
          ingredientText: printedName,
          formText: label.form_vocab_id ?? null,
          scoredDoseMg: asPrinted.dose,
          doseIsElemental: false,
        },
        { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
      ),
      compatibilitySection(
        {
          ingredient: printedName,
          formId: null,
          actives: label.actives ?? [],
          otherActives: label.other_actives ?? [],
          evidenceFormFit: { status: "ingredient_not_scored", scored_forms: [], form_strength: null, form_basis: null },
        },
        { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
      ),
      companyPromise,
      literatureWarningsSection(
        { ingredientText: printedName, formText: label.form_vocab_id ?? null, brand: label.brand, manufacturer: label.manufacturer },
        { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
      ),
    ]);
    stages.evidence_prior = seconds(deps.now() - tPrior);
    stages.literature_warnings = seconds(deps.now() - tLiteratureWarnings);
    out.status = "ingredient_not_supported";
    out.ingredient_label_text = label.ingredient_label_text;
    out.supported_ingredients = ingredientIds().sort();
    out.evidence_prior = prior;
    out.compatibility = compat;
    out.company = company;
    out.literature_warnings = literatureWarnings;
    out.queue = await enqueue(null, null, label.ingredient_label_text);
    out.meta.models.text = prior.model ?? compat.model.model ?? company.profile.model ?? literatureWarnings.model ?? null;
    out.meta.prompt_versions.evidence_prior = prior.prompt_version;
    out.meta.prompt_versions.compatibility = compat.model.prompt_version;
    out.meta.prompt_versions.company = company.profile.prompt_version;
    out.meta.prompt_versions.literature_warnings = literatureWarnings.prompt_version;
    return run.finish("ingredient_not_supported");
  }

  const elemental = elementalDoseRangeMg(ingredient, formId, label.compound_dose_mg);
  const scored = scoredDose(elemental.low, label.servings_per_day);
  out.product = {
    ingredient,
    form: formId,
    compound_dose_mg: label.compound_dose_mg,
    elemental_dose_mg: elemental,
    servings_per_day: label.servings_per_day,
    scored_dose_mg: scored.dose,
    scored_dose_basis: scored.basis,
    is_multi_ingredient: Boolean(label.is_multi_ingredient),
    other_actives: label.other_actives ?? [],
  };
  // ---- stage 2: evidence grade -- v3 draft lookup (see the header) --------
  const v3 = deps.gradeV3 ? deps.gradeV3(ingredient, formId) : null;
  if (v3) out.evidence_v3 = v3;
  const formFit: EvidenceFormFit = v3
    ? {
        status: v3.product_rule === "unknown" ? "form_not_scored" : "exact_form_scored",
        scored_forms: [],
        form_strength: null,
        form_basis: `evidence method v3 form rule: ${v3.product_rule}`,
      }
    : { status: "ingredient_not_scored", scored_forms: [], form_strength: null, form_basis: null };

  // ---- stage 4: compatibility (curated + model), in parallel with company --
  const compatPromise = (async () => {
    const t = deps.now();
    const section = await compatibilitySection(
      {
        ingredient,
        formId,
        actives: label.actives ?? [],
        otherActives: label.other_actives ?? [],
        evidenceFormFit: formFit,
      },
      { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
    );
    stages.compatibility = seconds(deps.now() - t);
    return section;
  })();

  // Model-decided literature disclosures (funding independence, publication
  // bias) -- founder 2026-09-16, run for EVERY scan (scored or not), in
  // parallel with 4, 5 and 2b, and degrading on its own like the rest.
  const literatureWarningsPromise = (async () => {
    const t = deps.now();
    const section = await literatureWarningsSection(
      {
        ingredientText: label.ingredient_label_text ?? ingredient.replace(/_/g, " "),
        formText: formId ? formId.replace(/_/g, " ") : null,
        brand: label.brand,
        manufacturer: label.manufacturer,
      },
      { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
    );
    stages.literature_warnings = seconds(deps.now() - t);
    return section;
  })();

  // Stage 2b: ask the model what the literature says. In parallel with 4 and 5.
  const priorPromise = (async (): Promise<EvidencePriorSection> => {
    const t = deps.now();
    const section = await evidencePriorSection(
      {
        ingredientText: label.ingredient_label_text ?? ingredient.replace(/_/g, " "),
        formText: formId ? formId.replace(/_/g, " ") : null,
        // Prefer the elemental daily dose; fall back to the printed mass when
        // the conversion refused, flagged so the prompt does not read a
        // compound mass as an elemental one.
        scoredDoseMg: scored.dose ?? scoredDose(label.compound_dose_mg, label.servings_per_day).dose,
        doseIsElemental: scored.dose !== null,
      },
      { chatJson: deps.chatJson, timeoutMs: Math.max(1000, modelBudget), allowModel },
    );
    stages.evidence_prior = seconds(deps.now() - t);
    return section;
  })();

  const [compat, company, prior, literatureWarnings] = await Promise.all([
    compatPromise,
    companyPromise,
    priorPromise,
    literatureWarningsPromise,
  ]);
  out.compatibility = compat;
  out.company = company;
  out.literature_warnings = literatureWarnings;
  out.evidence_prior = prior;
  out.meta.prompt_versions.evidence_prior = prior.prompt_version;
  out.meta.prompt_versions.compatibility = compat.model.prompt_version;
  out.meta.prompt_versions.company = company.profile.prompt_version;
  out.meta.prompt_versions.literature_warnings = literatureWarnings.prompt_version;
  out.meta.models.text = compat.model.model ?? company.profile.model ?? prior.model ?? literatureWarnings.model ?? null;

  out.census = await census(ingredient, deps.fetch);
  out.queue = await enqueue(ingredient, formId, label.ingredient_label_text);

  const caveats: Array<{ code: string; text: string }> = [];
  if (typed) {
    caveats.push({
      code: "typed_not_verified",
      text:
        "You typed these figures. Nobody read them off a label. This analysis is about the ingredient, form and " +
        "dose you entered. Nothing here checked that a real product contains them.",
    });
  }
  if (label.is_multi_ingredient) {
    caveats.push({
      code: "multi_ingredient_product",
      text:
        `This product contains more than one active ingredient. Everything here is about ${ingredient.replace(/_/g, " ")} ` +
        "on its own. A blend is a different question.",
    });
  }
  if (elemental.basis === "compound_only" || elemental.basis === "unstated") {
    caveats.push({
      code: "dose_not_convertible",
      text:
        "Your dose could not be checked. " +
        (elemental.basis === "unstated"
          ? typed
            ? "No per-serving dose was entered."
            : "The label prints no per-serving amount for this ingredient."
          : "The label does not say how much of this form is water, so the amount of the active ingredient in it " +
            "cannot be worked out without guessing."),
    });
  }
  if (scored.basis === "per_serving") {
    caveats.push({
      code: "servings_not_stated",
      text: typed
        ? "You did not enter how many servings you take a day, so the dose in one serving was used. Your daily dose may be higher."
        : "The label does not say how many servings are taken a day, so the dose in one serving was used. Your daily dose may be higher.",
    });
  }
  if (!allowModel) {
    caveats.push({
      code: "model_sections_skipped",
      text: "Reading the label used up most of the time this scan is allowed. The literature orientation, the company profile, the ingredient compatibility check and the literature disclosures were skipped.",
    });
  }
  if (caveats.length) out.caveats = caveats;

  return run.finish(v3 ? "graded_draft" : "not_graded");
}
