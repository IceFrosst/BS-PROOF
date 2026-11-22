"""
An index review's forest plots and risk-of-bias figure, read by two models
(V3PF + V3PFR), -> the per-trial rows v3.trials.check_table uses (docs/V3.md §12).

Measured 2026-11-20 (M4 stage 2): the 9 open index reviews of creatine and vitamin D
print per-trial effects only in forest plots and per-trial RoB only in figures. A
figure has no text to quote, so three checks stand in for the quote:
  1. the figure's TOTAL row equals the result's estimate and CI as printed in the
     text (already quote-verified), at the precision the two print;
  2. both readers copy the same lines with the same numbers (CLAUDE.md invariant 9);
  3. v3.trials.check_table: the rows re-pool to the review's estimate.
RoB from the figure: a trial's overall judgement counts only when both readers read
the same one, and only when the figure prints an overall judgement (never derived
from domains).
"""
from __future__ import annotations

import re
from typing import Optional

from v3 import reviews as RV
from v3 import rules
from v3 import trials as T

ROW_NUMBERS = ("n_supplement", "n_control", "events_supplement", "events_control", "mean_supplement",
               "sd_supplement", "mean_control", "sd_control", "effect", "ci_low", "ci_high")


def _decimals(x: float) -> int:
    s = repr(float(x))
    if "e" in s:
        return 6
    return len(s.split(".")[1].rstrip("0")) if "." in s else 0


def same_printed(a, b) -> bool:
    """Two printings of one number agree at the coarser precision (0.31 vs 0.310; 3.4 vs 3.39)."""
    if a is None or b is None:
        return False
    d = min(_decimals(a), _decimals(b))
    return abs(round(a, d) - round(b, d)) < 1e-9


def total_matches(fig: dict, result: dict) -> bool:
    return all(same_printed(fig.get(f), result.get(g)) for f, g in
               (("total_estimate", "estimate"), ("total_ci_low", "ci_low"), ("total_ci_high", "ci_high")))


def _label(s: str) -> str:
    """Compared folded: one reader copies 'SandKühler 2023 (BDS)', the other 'SandkUhler 2023
    (BDS)' (measured 2026-11-22, creatine memory, the only difference in 36 lines)."""
    return re.sub(r"[^a-z0-9]+", " ", T.fold(RV.norm(s or ""))).strip()


EFFECT = ("effect", "ci_low", "ci_high")


def _core(a: dict, b: dict) -> tuple:
    """The numbers a line is pooled from (v3.trials.row_trial): its effect and CI when both
    readers copied one; else the arm numbers (means, SDs, n; or events and n). A line both
    read as "Not estimable" is not pooled (v3.trials.check_table): only that must agree."""
    if a.get("not_estimable") and b.get("not_estimable"):
        return ("not_estimable",)
    if all(a.get(f) is not None and b.get(f) is not None for f in EFFECT):
        return EFFECT + ("not_estimable",)
    return ROW_NUMBERS + ("not_estimable",)


def reconcile_rows(first: list, second: list) -> tuple[Optional[list], list]:
    """Both readers' lines, position by position: same count, same labels, and the same
    numbers the line is pooled from. Any difference there drops the table (a partial table
    is worse than none). Another number the readers disagree on (an arm mean or SD beside a
    printed effect, n, a weight) becomes unknown, as reconcile.counts does for a review's
    counts. Measured 2026-11-20 (creatine memory, 36 lines): one reader copied an arm mean
    9 as 9.1 while both copied the line's effect and CI; the whole table was dropped."""
    if len(first) != len(second):
        return None, [f"readers copied {len(first)} and {len(second)} lines"]
    rows, notes = [], []
    for i, (a, b) in enumerate(zip(first, second)):
        if _label(a.get("trial")) != _label(b.get("trial")):
            return None, [f"line {i + 1}: labels differ ({a.get('trial')!r} vs {b.get('trial')!r})"]
        core = _core(a, b)
        diff = [f for f in core if a.get(f) != b.get(f)]
        if diff:
            return None, [f"line {i + 1} {a.get('trial')!r}: readers differ on {', '.join(diff)}"]
        row = {**a, "source": "figure", "registry_id": None, "rob_overall": None}
        side = [f for f in ROW_NUMBERS + ("weight_percent",) if f not in core and a.get(f) != b.get(f)]
        for f in side:
            row[f] = None
        if side:
            notes.append(f"line {i + 1}: {', '.join(side)} differ between readers: unknown")
        rows.append(row)
    return rows, notes


def _rob_key(label: str, year) -> tuple:
    """(first word, year, letter): 'Alves 2013a (Delay Recall)' -> ('alves', 2013, 'a')."""
    return T.trial_key(_label(label), year)


def rob_reading(answer: Optional[dict]) -> Optional[dict]:
    """V3PF v3.1 puts the RoB figure's fields at the top level (rob_figure_index, ...)."""
    if not answer:
        return None
    return {k: answer.get("rob_" + k) for k in ("figure_index", "tool", "has_overall", "trials")}


def rob1_overall(domains) -> str:
    """rules.json rob1.overall (Cochrane Handbook 5.1 Table 8.7.a, every domain key)."""
    if "high" in domains:
        return "high"
    return "low" if all(d == "low" for d in domains) else "some_concerns"


def reconcile_rob(first: Optional[dict], second: Optional[dict]) -> tuple[dict, list]:
    """(trial key -> overall, notes). Only figures that print an overall judgement, read
    the same by both readers; a trial listed twice or read differently is unknown."""
    if not first or not second or first.get("figure_index") is None:
        return {}, []
    derive = False
    if not (first.get("has_overall") and second.get("has_overall")):
        if not (first.get("tool") == second.get("tool") == "rob1" and rules.rule("rob1.overall")):
            return {}, ["the risk-of-bias figure prints no overall judgement per trial (both readers must say it does)"]
        derive = True                                       # rules.json rob1.overall

    def judgement(t):
        if not derive:
            return t.get("overall")
        d = t.get("domains") or []
        # every domain, as both readers copied it (compared whole below)
        return tuple(d) if d and None not in d else None

    def index(r):
        out = {}
        for t in r.get("trials") or []:
            out.setdefault(_rob_key(t.get("trial"), t.get("year")), []).append(judgement(t))
        return out
    a, b = index(first), index(second)
    out, notes = {}, []
    for k in set(a) | set(b):
        x, y = a.get(k, []), b.get(k, [])
        if len(x) == 1 and len(y) == 1 and x[0] is not None and x[0] == y[0]:
            out[k] = rob1_overall(x[0]) if derive else x[0]
        elif x or y:
            notes.append(f"RoB {k[0]} {k[1]}{k[2]}: read {x} and {y}: unknown")
    return out, notes


def attach_rob(rows: list, rob: dict) -> list:
    """Each row's overall RoB from the reconciled figure: by first word, year and letter;
    else by first word and year when the figure has exactly one such trial."""
    loose: dict = {}
    for (w, y, _), v in rob.items():
        loose.setdefault((w, y), []).append(v)
    out = []
    for r in rows:
        k = _rob_key(r.get("trial"), r.get("year"))
        v = rob.get(k)
        if v is None and len(loose.get(k[:2], [])) == 1:
            v = loose[k[:2]][0]
        out.append({**r, "rob_overall": v})
    return out


def figure_rows(result: dict, first: Optional[dict], second: Optional[dict], rob: dict) -> tuple[list, list]:
    """The rows for one pooled result from both readers' entries for it."""
    if not first or not second:
        return [], []
    notes = []
    for side, e in (("first", first), ("second", second)):
        if e.get("figure_index") is None or not e.get("rows"):
            return [], [f"{side} reader found no forest plot with per-trial lines for this result"]
        if not total_matches(e, result):
            return [], [f"{side} reader's figure total {e.get('total_estimate')} "
                        f"[{e.get('total_ci_low')}, {e.get('total_ci_high')}] is not the result's "
                        f"{result.get('estimate')} [{result.get('ci_low')}, {result.get('ci_high')}]"]
    if first["figure_index"] != second["figure_index"]:
        return [], ["the readers used different figures"]
    rows, n = reconcile_rows(first["rows"], second["rows"])
    if rows is None:
        return [], n
    return attach_rob(rows, rob), notes + n
