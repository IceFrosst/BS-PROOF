/*
 * WHAT THE LIST SCREEN MAY OFFER (GET /api/graded, docs/ui/UPDATES-01.md §2, founder
 * 2026-12-01): every ingredient and form that has at least one draft grade in the
 * committed v3 export (data/v3/grades/, docs/APP.md §4).
 *
 * A form counts when typing it would give at least one record that is a letter
 * (`status: "complete"`, `label: null`) or a "?" with a partial rating
 * (`status: "incomplete"`). Records that are only `not_gradable`, `no_evidence` or
 * `human_review` do not count. A catalog form flagged `unspecified` is never listed,
 * and an ingredient left with no form is left out.
 *
 * DERIVED, NEVER HARD-CODED: a newly committed export appears here with no code change.
 * This reads record states only; no grade maths runs in TypeScript (Python is canonical).
 * Labels and order come from the GET /api/scan catalog (vocab/form.json).
 */
import fs from "node:fs";

import { ingredientCatalog } from "./catalog";
import { loadV3Export, V3_DATA_DIR, type V3Record } from "./grade-v3";

export interface GradedForm {
  id: string;
  label: string;
}

export interface GradedIngredient {
  id: string;
  label: string;
  forms: GradedForm[];
}

/** A letter, or a "?" with a partial rating: the record states that make a form "graded". */
export function countsAsGraded(record: Pick<V3Record, "status" | "label">): boolean {
  return (record.status === "complete" && record.label === null) || record.status === "incomplete";
}

/** The ingredient ids that have an export file (unreadable ones are dropped by the loader). */
function exportedIngredients(dir: string): Set<string> {
  try {
    return new Set(
      fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => f.slice(0, -5)),
    );
  } catch {
    return new Set();
  }
}

export function gradedCatalog(dir: string = V3_DATA_DIR): GradedIngredient[] {
  const exported = exportedIngredients(dir);
  const out: GradedIngredient[] = [];
  for (const ingredient of ingredientCatalog()) {
    if (!exported.has(ingredient.id)) continue;
    const doc = loadV3Export(ingredient.id, dir);
    if (!doc) continue;
    const forms = ingredient.forms
      .filter((form) => !form.unspecified)
      .filter((form) => {
        const entry = doc.forms[form.id];
        return !!entry && Object.values(entry.outcomes).some((records) => records.some(countsAsGraded));
      })
      .map((form) => ({ id: form.id, label: form.label }));
    if (forms.length) out.push({ id: ingredient.id, label: ingredient.label, forms });
  }
  return out;
}
