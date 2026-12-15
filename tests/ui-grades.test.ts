/*
 * The Grades screen's view logic (lib/ui/grades.ts) against the REAL example answers in
 * docs/api/examples/ (the committed v3 export behind them). Pins the display rules
 * (docs/API.md): a letter never without its parts; no data never looks like a grade;
 * incomplete is "?" with "at most X"; typed answers show no read confidence.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { ScanResponse } from "@/lib/api/contract";
import { aboutView, cardRank, cardsFor, effectView, groupLabel, methodFlags, sectionTitle, typedCaveat } from "@/lib/ui/grades";
import { stringsFor } from "@/lib/ui/strings";

const strings = stringsFor("en");

const example = (name: string) =>
  (JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8")) as { body: ScanResponse }).body;

const vitaminD = example("manual-vitamin-d3");
const creatine = example("manual-creatine-monohydrate");
const twoIngredients = example("photo-two-ingredients");
const hcl = example("manual-creatine-hcl");

const allCards = [vitaminD, creatine].flatMap((r) => r.ingredients!.flatMap((i) => cardsFor(i, strings)));

describe("cards: the display rules", () => {
  it("one card per record", () => {
    const ev = vitaminD.ingredients![0].evidence_v3!;
    const cards = cardsFor(vitaminD.ingredients![0], strings);
    expect(cards).toHaveLength(ev.outcomes.reduce((n, o) => n + o.records.length, 0));
    expect(new Set(cards.map((c) => c.key)).size).toBe(cards.length);
  });

  it("best first: letters, 'at most', too uncertain, no letter, no review, not graded", () => {
    const c = strings.card;
    for (const ingredient of [...vitaminD.ingredients!, ...creatine.ingredients!]) {
      const ranks = cardsFor(ingredient, strings).map((c) => cardRank(c, strings));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
    const heads = cardsFor(vitaminD.ingredients![0], strings).map((card) => (card.kind === "letter" ? "letter" : card.headline));
    const order = ["letter", c.atMost("D"), c.atMost("F"), c.tooUncertain, c.noLetter, c.noReview, c.notGraded].filter((h) => heads.includes(h));
    expect([...new Set(heads)]).toEqual(order);
    // Creatine: a real letter (A) on top.
    expect(cardsFor(creatine.ingredients![0], strings)[0]).toMatchObject({ kind: "letter", tile: "A" });
  });

  it("a letter or '?' always travels with effect, CI, trials · people and certainty", () => {
    for (const card of allCards.filter((c) => c.kind !== "unrated")) {
      expect(card.tile).toMatch(/^[ABCDF?]$/);
      expect(card.facts).toBeDefined();
      for (const value of Object.values(card.facts!)) expect(value).toBeTruthy();
    }
  });

  it("no review and not graded have no tile and no numbers: never a grade, never an F", () => {
    const unrated = allCards.filter((c) => c.kind === "unrated");
    expect(unrated.length).toBeGreaterThan(0);
    for (const card of unrated) {
      expect(card.tile).toBeUndefined();
      expect(card.facts).toBeUndefined();
      expect([strings.card.noReview, strings.card.notGraded]).toContain(card.headline);
    }
  });

  it("an incomplete grade is a dashed '?' with 'at most X' or 'may be too uncertain'", () => {
    const ev = vitaminD.ingredients![0].evidence_v3!;
    const records = ev.outcomes.flatMap((o) => o.records);
    const cards = cardsFor(vitaminD.ingredients![0], strings);
    const ev2 = ev.outcomes.flatMap((o) => o.records.map((r) => ({ key: `${o.outcome}|${r.node}`, r })));
    for (const { key, r } of ev2) {
      if (r.status !== "incomplete") continue;
      const card = cards.find((x) => x.key === key)!;
      expect(card.kind).toBe("question");
      expect(card.tile).toBe("?");
      expect(card.headline).toBe(r.cautious_letter && r.cautious_letter !== "?" ? `At most ${r.cautious_letter}` : strings.card.tooUncertain);
      for (const [domain] of r.certainty!.not_assessed) expect(card.sub).toContain(domain);
    }
    expect(records.length).toBe(ev2.length);
  });

  it("a complete record with letter '?' is a dashed '?' 'No letter for this group', with its numbers (UPDATES-04 §4)", () => {
    const ev = vitaminD.ingredients![0].evidence_v3!;
    const cards = cardsFor(vitaminD.ingredients![0], strings);
    const found = ev.outcomes.flatMap((o) =>
      o.records.filter((r) => r.status === "complete" && r.label === null && r.letter === "?").map((r) => ({ key: `${o.outcome}|${r.node}`, r })),
    );
    expect(found.length).toBeGreaterThan(0);
    for (const { key, r } of found) {
      const card = cards.find((x) => x.key === key)!;
      expect(card.kind).toBe("question");
      expect(card.tile).toBe("?");
      expect(card.headline).toBe(strings.card.noLetter);
      expect(card.sub).toBe(strings.card.noLetterSub);
      expect(card.facts).toBeDefined();
      expect(card.facts!.certainty).toBe(strings.card.certaintyLevel[r.certainty!.level]);
      expect(card.flags[0]).toBe(strings.card.draft);
    }
  });

  it("a complete letter reads 'Grade X'", () => {
    const card = cardsFor(creatine.ingredients![0], strings).find((c) => c.kind === "letter")!;
    expect(card.headline).toBe(`Grade ${card.tile}`);
  });

  it("every card has its warning strip, led by 'Draft grade.', then the grade's own flags", () => {
    for (const card of allCards) expect(card.flags[0]).toBe(strings.card.draft);
    const ev = vitaminD.ingredients![0].evidence_v3!;
    const falls = ev.outcomes.find((o) => o.outcome === "falls")!.records[0];
    const card = cardsFor(vitaminD.ingredients![0], strings).find((c) => c.key === `falls|${falls.node}`)!;
    expect(card.flags.slice(1)).toEqual(falls.flags.map((f) => f.text));
  });

  it("the outcome title is the API's plain name", () => {
    expect(cardsFor(creatine.ingredients![0], strings).map((c) => c.outcome)).toContain("Lean / fat-free mass");
  });
});

describe("effect: the review's printed number", () => {
  const records = (r: ScanResponse, outcome: string) => r.ingredients![0].evidence_v3!.outcomes.find((o) => o.outcome === outcome)!.records;

  it("a ratio shows the printed RR, not the benefit-positive log ratio", () => {
    const fracture = records(vitaminD, "fracture_any").find((r) => r.effect_as_printed?.estimate === 1.03)!;
    expect(effectView(fracture, strings)).toEqual({ label: "Effect (RR)", effect: "1.03", ci: "0.93 to 1.14" });
  });

  it("a mean difference shows its unit, signed", () => {
    const lean = records(creatine, "lean_body_mass").find((r) => r.effect_as_printed?.estimate === 1.39)!;
    expect(effectView(lean, strings)).toEqual({ label: "Effect (kg)", effect: "+1.39", ci: "1.07 to 1.7" });
  });

  it("an SMD is signed, negatives with a minus sign", () => {
    const strength = records(vitaminD, "muscle_strength")[0];
    expect(effectView(strength, strings)).toEqual({ label: "Effect (SMD)", effect: "+0.05", ci: "−0.11 to 0.2" });
  });
});

describe("group chip", () => {
  it("in plain words, leaving out mixed and not applicable", () => {
    const creatineNodes = creatine.ingredients![0].evidence_v3!.nodes;
    expect(groupLabel(creatineNodes.adult_rt_male, "Creatine", strings)).toBe("Men · 18–54 · resistance training");
    expect(groupLabel(creatineNodes.adult_rt_female, "Creatine", strings)).toBe("Women · 18–54 · resistance training");
    expect(groupLabel(creatineNodes.adult_no_rt, "Creatine", strings)).toBe("Adults 18–54 · no resistance training");
    expect(groupLabel(creatineNodes.older_cognition, "Creatine", strings)).toBe("Adults 55+");
    const dNodes = vitaminD.ingredients![0].evidence_v3!.nodes;
    expect(groupLabel(dNodes.adult_deficient, "Vitamin D", strings)).toBe("Adults 18–54 · low vitamin D");
    expect(groupLabel(dNodes.older_replete, "Vitamin D", strings)).toBe("Adults 65+ · enough vitamin D");
    // Groups named by their condition, and children (omega-3, vitamin C, magnesium nodes).
    expect(groupLabel({ id: "adult_hypertriglyceridaemia", age: [18, null], health: "condition" }, "Omega-3", strings))
      .toBe("Adults 18+ · with high triglycerides");
    expect(groupLabel({ id: "adult_hypertensive", health: "condition" }, "Omega-3", strings)).toBe("Adults · with high blood pressure");
    expect(groupLabel({ id: "pregnancy_leg_cramps", sex: "female", health: "condition" }, "Magnesium", strings))
      .toBe("Women · pregnant, with leg cramps");
    expect(groupLabel({ id: "some_new_group", age: [18, null], health: "condition" }, "X", strings))
      .toBe("Adults 18+ · with a health condition");
    expect(groupLabel({ id: "child_general", age: [0, 17], health: "healthy" }, "Vitamin C", strings)).toBe("Children 0–17");
  });
});

describe("sections, banner and about", () => {
  it("a graded and an ungraded ingredient: one pile, one notice", () => {
    const [c, m] = twoIngredients.ingredients!;
    expect(sectionTitle(c)).toBe("Creatine monohydrate");
    expect(cardsFor(c, strings).length).toBeGreaterThan(0);
    expect(sectionTitle(m)).toBe("Magnesium citrate");
    expect(cardsFor(m, strings)).toEqual([]);
  });

  it("creatine HCl typed: the notice, not cards", () => {
    expect(hcl.ingredients![0].status).toBe("not_graded");
    expect(cardsFor(hcl.ingredients![0], strings)).toEqual([]);
  });

  it("the banner is the API's method flags, once each; none when nothing is graded", () => {
    const flags = methodFlags([...twoIngredients.ingredients!, ...vitaminD.ingredients!]);
    expect(flags.map((f) => f.code)).toEqual(vitaminD.ingredients![0].evidence_v3!.method.flags.map((f) => f.code));
    expect(methodFlags(hcl.ingredients!)).toEqual([]);
  });

  it("the typed caveat comes from the API, on typed answers only", () => {
    expect(typedCaveat(vitaminD)).toBe(vitaminD.caveats!.find((c) => c.code === "typed_not_verified")!.text);
    expect(typedCaveat(twoIngredients)).toBeNull();
  });

  it("about a photo: the label's facts as printed", () => {
    const about = aboutView(twoIngredients, strings);
    expect(about.title).toBe("About your photo");
    expect(Object.fromEntries(about.rows.map((r) => [r.k, r.v]))).toEqual({
      Brand: "Testbrand",
      "Active ingredients": "Creatine Monohydrate, Magnesium (as magnesium citrate)",
      "Amount per serving": "5 g · 200 mg",
      "Serving size": "1 scoop (5 g)",
      "Servings per container": "100",
      Seals: "Informed Sport",
      Claims: "“Supports muscle strength”",
      "Read confidence": "High",
    });
  });

  it("about a selection: what was chosen, never a read confidence (display rule 6)", () => {
    const about = aboutView(vitaminD, strings);
    expect(about).toMatchObject({ title: "About your selection", badge: "Your input", photo: false, note: strings.grades.notVerified });
    expect(about.rows).toEqual([
      { k: "Supplement", v: "Vitamin D" },
      { k: "Form", v: "Vitamin D3 (cholecalciferol)" },
    ]);
  });
});
