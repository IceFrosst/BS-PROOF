/*
 * What the Grades screen shows, derived from a scan answer (docs/ui/UPDATES-02.md §4,
 * docs/API.md "Reading a record" and the display rules). Pure functions, no React, so the
 * mapping is unit-tested against the real example answers (tests/ui-grades.test.ts).
 *
 * Founder decisions (2026-12-02): the effect is the review's own printed number
 * (`effect_as_printed`) when it has one, because `estimate` is benefit-positive and, for a
 * ratio, a log ratio; outcome names come from the API (`outcome_label`); the group chip
 * leaves out "mixed" and "not applicable"; an unstated form shows its "?" cards.
 */
import type { ScanResponse } from "@/lib/api/contract";
import type { IngredientResult } from "@/lib/analyze/scan";
import type { EvidenceV3Section, V3Flag, V3Node, V3Record } from "@/lib/analyze/grade-v3";
import { strings } from "@/lib/ui/strings";

const LETTERS = new Set(["A", "B", "C", "D", "F"]);

/* ------------------------------------------------------------------- group */

/** A population group in plain words: "Men · 18–54 · resistance training". */
export function groupLabel(node: V3Node | undefined, ingredientLabel: string): string {
  const g = strings.group;
  if (!node) return g.adults;
  const who = node.sex === "male" ? g.men : node.sex === "female" ? g.women : g.adults;
  const [low, high] = node.age ?? [null, null];
  const age =
    low !== null && high !== null ? g.ageRange(low, high) : low !== null ? g.ageFrom(low) : high !== null ? g.ageTo(high) : null;
  // "Men · 18–54", but "Adults 18–54": a sex is its own part, "Adults" reads with the age.
  const parts = who === g.adults ? [age ? `${who} ${age}` : who] : age ? [who, age] : [who];
  if (node.training === "resistance_training") parts.push(g.resistance);
  if (node.training === "no_resistance_training") parts.push(g.noResistance);
  const nutrient = ingredientLabel.charAt(0).toLowerCase() + ingredientLabel.slice(1);
  if (node.nutrient_status === "deficient") parts.push(g.deficient(nutrient));
  if (node.nutrient_status === "replete") parts.push(g.replete(nutrient));
  if (node.health === "condition") parts.push(g.condition);
  return parts.join(" · ");
}

/* ------------------------------------------------------------------ effect */

const MINUS = "−";

function num(x: number, signed: boolean): string {
  const rounded = Math.round(x * 100) / 100;
  const text = Math.abs(rounded).toString();
  if (rounded < 0) return MINUS + text;
  return signed && rounded > 0 ? `+${text}` : text;
}

const RATIO_TYPES = new Set(["RR", "OR", "HR", "IRR", "RATIO"]);

/**
 * The effect, its 95% CI and its label; the review's printed number when there is one. As in
 * the design, a difference is signed ("+0.30") and its CI is not ("0.18 to 0.42"); negatives
 * always carry a minus sign.
 */
export function effectView(r: V3Record): { label: string; effect: string; ci: string } | null {
  const c = strings.card;
  const p = r.effect_as_printed;
  if (p && p.estimate !== null && p.ci[0] !== null && p.ci[1] !== null) {
    const type = (p.type ?? "").toUpperCase();
    const ratio = RATIO_TYPES.has(type);
    const what = type === "MD" || type === "WMD" ? (p.unit ?? type) : p.type ?? p.unit ?? "";
    return { label: c.effect(what), effect: num(p.estimate, !ratio), ci: c.ciRange(num(p.ci[0], false), num(p.ci[1], false)) };
  }
  if (r.estimate !== null && r.ci) {
    const kind = r.scale?.kind;
    const what = kind === "smd" ? "SMD" : kind === "ratio" ? (r.scale?.unit ?? "log ratio") : (r.scale?.unit ?? kind ?? "");
    return { label: c.effect(what), effect: num(r.estimate, true), ci: c.ciRange(num(r.ci[0], false), num(r.ci[1], false)) };
  }
  return null;
}

/* -------------------------------------------------------------------- card */

export type CardKind = "letter" | "question" | "unrated";

export interface CardView {
  key: string;
  outcome: string;
  group: string;
  kind: CardKind;
  /** The tile: a letter (solid) or "?" (dashed). Absent for unrated cards. */
  tile?: string;
  headline: string;
  sub: string;
  /** The numbers, always together (display rule 1). Absent for unrated cards. */
  facts?: { effectLabel: string; effect: string; ci: string; trialsPeople: string; certainty: string };
  /** The warning strip: "Draft grade." then the grade's own flags. */
  flags: string[];
}

function facts(r: V3Record): NonNullable<CardView["facts"]> {
  const c = strings.card;
  const e = effectView(r);
  const level = r.certainty?.level;
  return {
    effectLabel: e?.label ?? c.effect(c.notReported),
    effect: e?.effect ?? c.notReported,
    ci: e?.ci ?? c.notReported,
    trialsPeople: `${r.k ?? c.notReported} · ${r.n ?? c.notReported}`,
    certainty: level ? (c.certaintyLevel[level] ?? level) : c.notAssessed,
  };
}

const flagTexts = (flags: V3Flag[]) => flags.map((f) => f.text);

/** One card per record (docs/API.md "Reading a record"); `cardsFor` orders them. */
export function cardView(r: V3Record, outcome: { outcome: string; outcome_label: string }, ev: EvidenceV3Section, ingredientLabel: string): CardView {
  const c = strings.card;
  const base = {
    key: `${outcome.outcome}|${r.node}`,
    outcome: outcome.outcome_label,
    group: groupLabel(ev.nodes[r.node], ingredientLabel),
  };
  const strip = (flags: V3Flag[]) => [c.draft, ...flagTexts(flags)];

  if (r.status === "human_review") {
    return { ...base, kind: "unrated", headline: c.review, sub: c.reviewSub, flags: strip(r.flags) };
  }
  if (r.label === "not_gradable") {
    return { ...base, kind: "unrated", headline: c.noReview, sub: c.noReviewSub, flags: strip(r.flags) };
  }
  if (r.label === "no_evidence") {
    // The reason is the grade's own first flag; the strip carries the rest.
    const [reason, ...rest] = r.flags;
    return { ...base, kind: "unrated", headline: c.notGraded, sub: reason?.text ?? c.notGradedSub, flags: strip(rest) };
  }
  if (r.status === "incomplete") {
    const cautious = r.cautious_letter && LETTERS.has(r.cautious_letter) ? r.cautious_letter : null;
    const parts = (r.certainty?.not_assessed ?? []).map(([domain]) => domain);
    return {
      ...base,
      kind: "question",
      tile: "?",
      headline: cautious ? c.atMost(cautious) : c.tooUncertain,
      sub: parts.length ? c.couldNotAssess(parts.join("; ")) : "",
      facts: facts(r),
      flags: strip(r.flags),
    };
  }
  if (r.letter && LETTERS.has(r.letter)) {
    return { ...base, kind: "letter", tile: r.letter, headline: c.grade(r.letter), sub: c.gradeSub, facts: facts(r), flags: strip(r.flags) };
  }
  // Complete, no label, letter "?": no letter for this group, but the numbers are real.
  return { ...base, kind: "question", tile: "?", headline: c.noLetter, sub: c.noLetterSub, facts: facts(r), flags: strip(r.flags) };
}

/**
 * Where a card sits in its pile (founder 2026-12-02): best letters first (A to F), then the
 * "?" cards that still have a bound ("At most B" before "At most D"), then "May be too
 * uncertain", "No letter for this group", "No usable review", "Not graded" and "Waiting for
 * review". Ties keep the API's order.
 */
export function cardRank(card: CardView): number {
  const c = strings.card;
  const letters = ["A", "B", "C", "D", "F"];
  if (card.kind === "letter") return letters.indexOf(card.tile ?? "");
  if (card.kind === "question") {
    const bound = letters.find((l) => card.headline === c.atMost(l));
    if (bound) return 10 + letters.indexOf(bound);
    return card.headline === c.tooUncertain ? 20 : 21;
  }
  return card.headline === c.noReview ? 30 : card.headline === c.notGraded ? 31 : 32;
}

export function cardsFor(ingredient: IngredientResult): CardView[] {
  const ev = ingredient.evidence_v3;
  if (!ev) return [];
  const cards = ev.outcomes.flatMap((o) => o.records.map((r) => cardView(r, o, ev, ingredient.ingredient_label)));
  // Array.prototype.sort is stable, so equal ranks keep the API's order.
  return cards.sort((a, b) => cardRank(a) - cardRank(b));
}

/* -------------------------------------------------------------- the screen */

/** "Creatine monohydrate"; the ingredient alone when no form was resolved. */
export function sectionTitle(i: IngredientResult): string {
  return i.form && i.form_label ? i.form_label : i.ingredient_label;
}

/** The method flags of every graded ingredient, once each, in API order. */
export function methodFlags(ingredients: IngredientResult[]): V3Flag[] {
  const seen = new Set<string>();
  const out: V3Flag[] = [];
  for (const i of ingredients) {
    for (const f of i.evidence_v3?.method.flags ?? []) {
      if (seen.has(f.code)) continue;
      seen.add(f.code);
      out.push(f);
    }
  }
  return out;
}

export function typedCaveat(result: ScanResponse): string | null {
  if (result.source !== "manual") return null;
  return result.caveats?.find((c) => c.code === "typed_not_verified")?.text ?? null;
}

export interface AboutView {
  title: string;
  badge: string;
  rows: Array<{ k: string; v: string }>;
  note: string;
  photo: boolean;
}

/** "About your photo" from the label block, or "About your selection" from the typed input. */
export function aboutView(result: ScanResponse): AboutView {
  const g = strings.grades;
  if (result.source === "manual") {
    return {
      title: g.aboutSelection,
      badge: g.yourInput,
      rows: [
        { k: g.supplement, v: result.input?.ingredient_label ?? g.notPrinted },
        { k: g.form, v: result.input?.form_label ?? g.notPrinted },
      ],
      note: g.notVerified,
      photo: false,
    };
  }
  const l = result.label;
  const actives = l?.actives ?? [];
  const names = actives.length ? actives.map((a) => a.name).join(", ") : (l?.ingredient_label_text ?? g.notPrinted);
  const amounts = actives.length
    ? actives.some((a) => a.dose_unit_as_printed)
      ? actives.map((a) => a.dose_unit_as_printed ?? g.notPrinted.toLowerCase()).join(" · ")
      : g.notPrinted
    : (l?.dose_unit_as_printed ?? g.notPrinted);
  const list = (items: string[] | undefined, quote = false) =>
    items?.length ? items.map((x) => (quote ? `“${x}”` : x)).join(", ") : g.nonePrinted;
  return {
    title: g.aboutPhoto,
    badge: g.fromLabel,
    rows: [
      { k: g.brand, v: l?.brand ?? g.notPrinted },
      { k: g.actives, v: names },
      { k: g.amount, v: amounts },
      { k: g.servingSize, v: l?.serving_size_as_printed ?? g.notPrinted },
      { k: g.servingsPerContainer, v: l?.servings_per_container != null ? String(l.servings_per_container) : g.notPrinted },
      { k: g.seals, v: list(l?.certifications) },
      { k: g.claims, v: list(l?.claims_printed, true) },
      { k: g.readConfidence, v: l ? g.confidence[l.confidence] : g.notPrinted },
    ],
    note: g.checkBottle,
    photo: true,
  };
}

/* --------------------------------------------------------------- the request */

export type ScanOutcome = { ok: true; result: ScanResponse } | { ok: false; notice: string };

const SHOWN: ReadonlySet<string> = new Set(["graded_draft", "not_graded", "ingredient_not_supported"]);

/**
 * What to do with an answer of POST /api/scan: show the Grades screen, or go back with a
 * message (the stop-gap until checkpoint 3's error screens, founder 2026-12-02).
 */
export function readScanAnswer(http: number, body: unknown): ScanOutcome {
  const e = strings.errors;
  const status = body && typeof body === "object" ? (body as { status?: unknown }).status : undefined;
  if (http === 200) {
    const result = body as ScanResponse;
    if (status === "not_a_supplement_label") return { ok: false, notice: e.notALabel };
    if (status === "label_unreadable") return { ok: false, notice: e.unreadable };
    if (typeof status === "string" && SHOWN.has(status) && Array.isArray(result.ingredients) && result.ingredients.length) {
      return { ok: true, result };
    }
    return { ok: false, notice: e.failed };
  }
  if (http === 503 && status === "analyzer_unavailable") return { ok: false, notice: e.photoOff };
  if (http >= 400 && http < 500) return { ok: false, notice: e.request };
  return { ok: false, notice: e.failed };
}
