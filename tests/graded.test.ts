/*
 * GET /api/graded's rule (lib/analyze/graded.ts, docs/ui/UPDATES-01.md §2): a form is
 * listed when it has at least one letter or "?" record; unspecified forms never; an
 * ingredient with no such form is left out; derived from the export files only.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { V3_EXPORT_SCHEMA } from "@/lib/analyze/grade-v3";
import { countsAsGraded, gradedCatalog } from "@/lib/analyze/graded";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function tmp(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "graded-"));
  dirs.push(d);
  return d;
}

const rec = (status: string, label: string | null) => ({ node: "n", status, label });

function write(dir: string, ingredient: string, forms: Record<string, Array<ReturnType<typeof rec>>>) {
  const doc = {
    schema: V3_EXPORT_SCHEMA,
    ingredient,
    method: {},
    nodes: {},
    reviews: {},
    forms: Object.fromEntries(Object.entries(forms).map(([id, records]) => [id, { product_rule: "reference", outcomes: { x: records } }])),
  };
  fs.writeFileSync(path.join(dir, `${ingredient}.json`), JSON.stringify(doc));
}

describe("countsAsGraded", () => {
  it("counts a letter and a '?', never the non-grade states", () => {
    expect(countsAsGraded({ status: "complete", label: null })).toBe(true);
    expect(countsAsGraded({ status: "incomplete", label: null })).toBe(true);
    expect(countsAsGraded({ status: "complete", label: "not_gradable" })).toBe(false);
    expect(countsAsGraded({ status: "complete", label: "no_evidence" })).toBe(false);
    expect(countsAsGraded({ status: "human_review", label: null })).toBe(false);
  });
});

describe("gradedCatalog", () => {
  it("lists only graded, specified forms, with catalog labels and order", () => {
    const dir = tmp();
    write(dir, "creatine", {
      creatine_hcl: [rec("complete", "no_evidence"), rec("complete", "not_gradable")],
      creatine_monohydrate: [rec("complete", "not_gradable"), rec("incomplete", null)],
      creatine_unspecified: [rec("complete", null)],
      creatine_anhydrous: [rec("complete", null)],
    });
    expect(gradedCatalog(dir)).toEqual([
      {
        id: "creatine",
        label: "Creatine",
        forms: [
          { id: "creatine_monohydrate", label: "Creatine monohydrate" },
          { id: "creatine_anhydrous", label: "Creatine anhydrous" },
        ],
      },
    ]);
  });

  it("drops an ingredient with no graded form, and picks up a newly committed one", () => {
    const dir = tmp();
    write(dir, "creatine", { creatine_hcl: [rec("human_review", null)] });
    expect(gradedCatalog(dir)).toEqual([]);
    write(dir, "magnesium", { magnesium_citrate: [rec("incomplete", null)] });
    const out = gradedCatalog(dir);
    expect(out.map((i) => i.id)).toEqual(["magnesium"]);
    expect(out[0].forms.map((f) => f.id)).toEqual(["magnesium_citrate"]);
  });

  it("is empty, not an error, without exports or with an unreadable one", () => {
    expect(gradedCatalog(path.join(tmp(), "missing"))).toEqual([]);
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "creatine.json"), "{not json");
    expect(gradedCatalog(dir)).toEqual([]);
  });
});
