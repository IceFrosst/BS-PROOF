/*
 * The How it works screen's copied facts (docs/ui/UPDATES-04.md §3) against their sources, so
 * the screen cannot silently drift:
 * - the certainty x size grid (lib/ui/how.ts HOW_GRID) against the SIGNED letter matrix,
 *   vocab/v3/rules.json `matrix`;
 * - the static facts in strings.how (founder 2026-12-03: static, guarded by this test) against
 *   the committed export: the graded ingredients (the source of GET /api/graded), the worked
 *   example and the creatine HCl example.
 * And the first-visit flag (lib/ui/intro.ts) with its storage fallbacks.
 */
import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { gradedCatalog } from "@/lib/analyze/graded";
import { CERTAINTY_ROWS, GRADED_TODAY, HOW_GRID, SIZE_COLUMNS } from "@/lib/ui/how";
import { INTRO_KEY, markIntroSeen, resetIntroMemory, seenIntro } from "@/lib/ui/intro";
import { stringsFor } from "@/lib/ui/strings";

const strings = stringsFor("en");

const json = (...p: string[]) => JSON.parse(fs.readFileSync(path.join(process.cwd(), ...p), "utf8"));

describe("the certainty x effect grid", () => {
  const matrix = json("vocab", "v3", "rules.json").items.matrix.value as Record<string, Record<string, string>>;

  it("has exactly the signed matrix's rows and columns", () => {
    expect([...CERTAINTY_ROWS].sort()).toEqual(Object.keys(matrix).sort());
    for (const row of Object.keys(matrix)) expect([...SIZE_COLUMNS].sort()).toEqual(Object.keys(matrix[row]).sort());
  });

  it("shows the signed letter in every cell", () => {
    for (const row of CERTAINTY_ROWS) for (const size of SIZE_COLUMNS) expect(`${row}/${size}: ${HOW_GRID[row][size]}`).toBe(`${row}/${size}: ${matrix[row][size]}`);
  });

  it("has a label for every row and column", () => {
    for (const row of CERTAINTY_ROWS) expect(strings.how.matrix.certainty[row]).toBeTruthy();
    for (const size of SIZE_COLUMNS) expect(strings.how.matrix.size[size]).toBeTruthy();
  });
});

describe("static facts on How it works still match the pinned runs", () => {
  it("'Only creatine and vitamin D are graded today': GET /api/graded lists exactly these", () => {
    expect(gradedCatalog().map((i) => i.id).sort()).toEqual([...GRADED_TODAY].sort());
  });

  it("the worked example is the vitamin D3 / any fracture / older adults record", () => {
    const vd = json("data", "v3", "grades", "vitamin_d.json");
    const r = (vd.forms.vitamin_d3_cholecalciferol.outcomes.fracture_any as Array<Record<string, unknown>>).find((x) => x.node === "older_replete")!;
    const printed = r.effect_as_printed as { type: string; estimate: number; ci: [number, number] };
    expect({ k: r.k, n: r.n, letter: r.letter, status: r.status, category: r.category, level: (r.certainty as { level: string }).level }).toEqual({
      k: 7,
      n: 71899,
      letter: "F",
      status: "complete",
      category: "null",
      level: "high",
    });
    expect(printed).toMatchObject({ type: "RR", estimate: 1.03, ci: [0.93, 1.14] });
    const review = strings.how.example.rows[0].v;
    expect(review).toContain("7 trials, 71,899 people");
    expect(review).toContain("Risk ratio 1.03, 95% CI 0.93 to 1.14");
    expect(strings.how.example.letter).toBe(r.letter);
    // The 25% meaningful change is the yes/no fallback MID: -ln(0.75).
    expect((r.scale as { full: number }).full).toBeCloseTo(-Math.log(0.75), 6);
  });

  it("the 'Not graded' example: creatine HCl is form rule b, not graded", () => {
    const cr = json("data", "v3", "grades", "creatine.json");
    const records = Object.values(cr.forms.creatine_hcl.outcomes as Record<string, Array<{ label: string | null; form: { effective_rule: string } }>>).flat();
    // Outcomes with no usable review (creatine power) stay "No usable review" for every form.
    const reviewed = records.filter((r) => r.label !== "not_gradable");
    expect(reviewed.length).toBeGreaterThan(0);
    for (const r of reviewed) {
      expect(r.label).toBe("no_evidence");
      expect(r.form.effective_rule).toBe("rule_b");
    }
  });
});

describe("the first-visit flag", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetIntroMemory();
  });

  const broken = (store: "localStorage" | "sessionStorage") =>
    vi.spyOn(window, store, "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

  it("is not seen until marked, then remembered in localStorage", () => {
    expect(seenIntro()).toBe(false);
    markIntroSeen();
    expect(window.localStorage.getItem(INTRO_KEY)).toBe("1");
    resetIntroMemory();
    expect(seenIntro()).toBe(true);
  });

  it("falls back to sessionStorage when localStorage throws (once per session)", () => {
    broken("localStorage");
    markIntroSeen();
    expect(window.sessionStorage.getItem(INTRO_KEY)).toBe("1");
    resetIntroMemory();
    expect(seenIntro()).toBe(true);
  });

  it("falls back to sessionStorage when a localStorage write fails", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    markIntroSeen();
    expect(window.localStorage.getItem(INTRO_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(INTRO_KEY)).toBe("1");
  });

  it("falls back to memory when both throw (once per page load)", () => {
    broken("localStorage");
    broken("sessionStorage");
    expect(seenIntro()).toBe(false);
    markIntroSeen();
    expect(seenIntro()).toBe(true);
    resetIntroMemory();
    expect(seenIntro()).toBe(false);
  });
});
