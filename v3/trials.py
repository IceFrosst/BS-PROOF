"""
The trial layer's deterministic half (docs/V3.md §4 step 5; milestone M4).

Two inputs, both read by models elsewhere and verified before they arrive:
  - the index review's own per-trial rows (its forest-plot / RoB table, stage 2):
    one row per included trial for one pooled analysis, on the review's scale;
  - newer trials (stage 4), each already reduced to one effect on the same scale
    (v3.effects) with its RoB 2 overall (v3.rob2).

From them: the risk-of-bias weight share (certainty.rob.*), whether the review's
table is trustworthy (it must re-pool to the review's estimate,
validation.repool_tolerance_sd), the update re-pool, and the large-trial
override (override.*). Reviews are never pooled with each other; a review's
pooled estimate is never split back onto trials (CLAUDE.md invariant 6): only
the review's own per-trial rows are re-pooled.

Scales: rows and trials are on the review's raw analysis scale, arm 1 minus arm 2
as the review prints it: MD or SMD as printed, ratios as natural logs.
"""
from __future__ import annotations

import math
import re
import unicodedata
from dataclasses import dataclass, field
from typing import Optional, Sequence

from v3 import rules, selection

Z95 = 1.959963984540054
RATIOS = ("RR", "OR", "HR")
ROB_LEVELS = ("low", "some_concerns", "high")


def raw(value: float, effect_type: str) -> float:
    return math.log(value) if effect_type in RATIOS else value


def _from_arms(row: dict, effect_type: str, convention: Optional[str]) -> Optional[selection.Trial]:
    """A row that prints arm means and SDs (an outcome-data table), or events per arm for a
    risk ratio (a forest plot's events/total columns), but no trial effect with its CI."""
    from v3 import effects
    rob = row.get("rob_overall") if row.get("rob_overall") in ROB_LEVELS else None
    if effect_type == "RR":
        ev = [row.get(k) for k in ("events_supplement", "n_supplement", "events_control", "n_control")]
        if None in ev:
            return None
        try:
            e = effects.log_rr(*ev)
        except ValueError:
            return None
        return None if e is None else selection.Trial(row.get("trial") or "?", e.effect, e.variance, e.n, rob)
    a = [row.get(k) for k in ("mean_supplement", "sd_supplement", "n_supplement",
                              "mean_control", "sd_control", "n_control")]
    if effect_type not in ("MD", "SMD") or None in a:
        return None
    try:
        e = (effects.md if effect_type == "MD" else effects.smd)(*a)
    except ValueError:
        return None
    sign = -1 if convention == "control_minus_supplement" else 1
    return selection.Trial(row.get("trial") or "?", sign * e.effect, e.variance, e.n, rob)


def row_trial(row: dict, effect_type: str, convention: Optional[str] = None) -> Optional[selection.Trial]:
    """A printed per-trial row -> Trial on the raw scale (variance from its 95% CI; else from
    its arm means and SDs), or None."""
    e, lo, hi = row.get("effect"), row.get("ci_low"), row.get("ci_high")
    if e is None or lo is None or hi is None:
        return _from_arms(row, effect_type, convention)
    if effect_type in RATIOS and min(e, lo, hi) <= 0:
        return None
    a, b = raw(lo, effect_type), raw(hi, effect_type)
    se = abs(b - a) / (2 * Z95)
    if se <= 0:
        return None
    n = (row.get("n_supplement") or 0) + (row.get("n_control") or 0)
    rob = row.get("rob_overall") if row.get("rob_overall") in ROB_LEVELS else None
    return selection.Trial(row.get("trial") or "?", raw(e, effect_type), se * se, n, rob)


def rows_for(result: dict, rows: Sequence[dict]) -> list[dict]:
    """The rows of the pooled analysis that gave `result`: same outcome and effect type, and
    the pooled estimate the reader saw printed with them equal to the result's estimate."""
    return [r for r in rows
            if r.get("outcome_id") == result.get("outcome_id")
            and r.get("effect_type") == result.get("effect_type")
            and r.get("pooled_estimate") is not None
            and math.isclose(r["pooled_estimate"], result["estimate"], abs_tol=1e-9)]


@dataclass
class TableCheck:
    usable: bool
    reason: str
    trials: list = field(default_factory=list)
    pool: Optional[selection.Pool] = None
    weights: Optional[list] = None      # the review's printed weights (%), one per trial, when all printed
    matched_by: Optional[str] = None    # reml | printed_weights


def fold(text) -> str:
    """Lower case, accents stripped: 'SandKühler' and 'SandkUhler' -> 'sandkuhler'."""
    t = unicodedata.normalize("NFKD", str(text or ""))
    return "".join(c for c in t if not unicodedata.combining(c)).lower()


def trial_key(label, year=None) -> tuple:
    """One trial behind a forest line: (first word, year, letter). 'Pinto 2016' twice (two
    comparisons of one trial) is one key; 'Alves 2013a' and 'Alves 2013b' are two."""
    t = fold(label)
    words = re.findall(r"[a-z]+", t)
    m = re.search(r"\b(19\d{2}|20\d{2})([a-z]?)\b", t)
    return (words[0] if words else "", year or (int(m.group(1)) if m else None), m.group(2) if m else "")


def distinct_trials(rows: Sequence[dict]) -> int:
    return len({trial_key(r.get("trial"), r.get("year")) for r in rows})


def several_lines_per_trial(rows: Sequence[dict]) -> bool:
    return distinct_trials(rows) < len(rows)


def n_bounds(rows: Sequence[dict]) -> Optional[tuple]:
    """rules.json certainty.imprecision.n_bound: exact bounds on the participants in a table
    where a trial has several lines (a shared control arm would be counted twice by a sum).
    Low: per trial, its largest line (every line is a subset of the trial's analysed arms).
    High: every line summed (each analysed arm appears in at least one line).
    None unless every line prints both arms' n."""
    by: dict = {}
    for x in rows:
        a, b = x.get("n_supplement"), x.get("n_control")
        if a is None or b is None:
            return None
        by.setdefault(trial_key(x.get("trial"), x.get("year")), []).append(a + b)
    if not by:
        return None
    return sum(max(v) for v in by.values()), sum(sum(v) for v in by.values())


def opposite_directions(ts: Sequence[selection.Trial]) -> bool:
    """rules.json certainty.inconsistency.opposite_directions: at least one trial's 95 % CI
    entirely above 0 and another's entirely below 0 (benefit-positive; log scale for ratios).
    The CI is effect +/- 1.96 SE; a printed CI touching 0 (rounded to 6 places) is not 'entirely'."""
    lo = [round(t.effect - 1.96 * math.sqrt(t.variance), 6) for t in ts]
    hi = [round(t.effect + 1.96 * math.sqrt(t.variance), 6) for t in ts]
    return any(x > 0 for x in lo) and any(x < 0 for x in hi)


def check_table(result: dict, rows: Sequence[dict], vocab_dir=None) -> TableCheck:
    """A table is used only when it has one computable row per pooled trial and re-pools to
    the review's printed estimate (validation.repool_tolerance_sd; for a mean difference in
    natural units the same fraction of the larger of |estimate| and the CI half-width,
    rules.json validation.repool_tolerance_md): by REML, or, when every row prints its
    weight, by the review's own weights (a fixed-effect or Mantel-Haenszel review weighs
    trials differently from REML; the printed weights reproduce its estimate). A row
    printed "Not estimable" (no events in either arm: no information, Handbook 10.4.4.2)
    counts toward k but is not pooled."""
    et = result.get("effect_type")
    if not rows:
        return TableCheck(False, "no per-trial table")
    pooled = [r for r in rows if not r.get("not_estimable")]
    if not pooled:
        return TableCheck(False, "every per-trial row is not estimable")
    trials = [row_trial(r, et, result.get("convention")) for r in pooled]
    if any(t is None for t in trials):
        return TableCheck(False, "a per-trial row lacks an effect with its CI, or arm means and SDs")
    # k counts trials; a forest plot can print one line per comparison (a trial with two
    # supplement arms or two measures). Measured 2026-11-22: creatine older lean mass
    # (fnut.2026.1919884), 8 lines from 6 trials, k = 6, re-pools to 0.370 vs 0.35 printed.
    # The re-pool below still decides; every line is pooled, as the review pooled it.
    k = result.get("k")
    n_trials = distinct_trials(rows)
    if k is not None and k not in (len(rows), len(trials), n_trials):
        return TableCheck(False, f"table has {len(rows)} lines from {n_trials} trials, the result says k = {k}")
    pool = selection.repool(trials, vocab_dir)
    est = raw(result["estimate"], et)
    tol = rules.rule("validation.repool_tolerance_sd", vocab_dir)
    if et == "MD":
        md = rules.rule("validation.repool_tolerance_md", vocab_dir)
        half = abs(raw(result["ci_high"], et) - raw(result["ci_low"], et)) / 2
        tol = md * max(abs(est), half)
    w = [r.get("weight_percent") for r in pooled]
    weights = w if all(x is not None and x > 0 for x in w) else None
    if abs(pool.estimate - est) <= tol:
        return TableCheck(True, "", trials, pool, weights, "reml")
    if weights:
        wmean = sum(x * t.effect for x, t in zip(weights, trials)) / sum(weights)
        if abs(wmean - est) <= tol:
            return TableCheck(True, "", trials, pool, weights, "printed_weights")
    return TableCheck(False, f"table re-pools to {pool.estimate:.3f}, the review prints "
                             f"{est:.3f} (tolerance {tol:.3f})", trials, pool, weights)


def table_weights(check: TableCheck) -> list[float]:
    """Each pooled trial's share of the weight: the review's printed weights when every row
    prints one (the meta-analysis weight the rule names), else the REML re-pool's."""
    w = check.weights or [1 / (t.variance + (check.pool.tau2 or 0.0)) for t in check.trials]
    total = sum(w)
    return [x / total for x in w]


def rob_bound(check: TableCheck, vocab_dir=None) -> tuple[Optional[float], float, float]:
    """(share or None, known high-risk weight, weight with unknown RoB): certainty.rob.weight_bound.
    The share is returned only when the unknown trials cannot change the comparison with
    certainty.rob.high_risk_weight_share."""
    thr = rules.rule("certainty.rob.high_risk_weight_share", vocab_dir)
    w = table_weights(check)
    hi = sum(x for x, t in zip(w, check.trials) if t.rob_overall == "high")
    unknown = sum(x for x, t in zip(w, check.trials) if t.rob_overall is None)
    if unknown == 0 or hi > thr or hi + unknown <= thr:
        return hi, hi, unknown
    return None, hi, unknown


def rob_share(result: dict, check: Optional[TableCheck], vocab_dir=None) -> tuple[Optional[float], Optional[str]]:
    """(share of weight from RoB-high trials, source). Source 'weights' (every trial's RoB
    known; table_weights), 'weight_bound' (some unknown, but they cannot change the answer:
    certainty.rob.weight_bound), or 'count' (certainty.rob.count_share_fallback)."""
    if check is not None and check.usable:
        if all(t.rob_overall for t in check.trials):
            return sum(x for x, t in zip(table_weights(check), check.trials) if t.rob_overall == "high"), "weights"
        if rules.rule("certainty.rob.weight_bound", vocab_dir):
            share, _, _ = rob_bound(check, vocab_dir)
            if share is not None:
                return share, "weight_bound"
    fallback = rules.rule("certainty.rob.count_share_fallback", vocab_dir)
    if fallback:
        hi, tot = result.get("rob_trials_high"), result.get("rob_trials_total")
        if hi is not None and tot:
            return hi / tot, "count"
    return None, None


@dataclass
class Update:
    mode: str                         # none | repooled | not_incorporated
    pool: Optional[selection.Pool] = None
    flags: list = field(default_factory=list)
    override: list = field(default_factory=list)   # trial ids that trigger human review
    incorporated: int = 0
    not_incorporated: int = 0
    direction: Optional[str] = None                # + | - | mixed (benefit sign) when not incorporated


def _direction(trials: Sequence[selection.Trial], benefit_sign: int) -> str:
    signs = {(t.effect * benefit_sign > 0) - (t.effect * benefit_sign < 0) for t in trials}
    return {frozenset({1}): "+", frozenset({-1}): "-"}.get(frozenset(signs - {0}), "mixed")


def update(result: dict, check: Optional[TableCheck], new: Sequence[selection.Trial],
           benefit_sign: int, vocab_dir=None) -> Update:
    """docs/V3.md §4 step 5. `new`: newer trials on the review's raw scale. `benefit_sign`:
    +1 when a positive raw effect is a benefit. With a usable table: re-pool table + new
    trials; otherwise keep the review's estimate and say what was not incorporated. Every
    newer trial is checked for the large-trial override against the review's estimate."""
    u = Update("none")
    if not new:
        return u
    est = raw(result["estimate"], result["effect_type"])
    u.override = [t.id for t in new if selection.override_needed(t, est, result.get("n"), vocab_dir)]
    # A large trial that contradicts the review but whose RoB is unknown (or v3's own RoB 2,
    # not used while rules.json rob2.v3_reads_in_grades is false): flagged, never an override.
    unvalidated = [t.id for t in new if t.rob_overall is None and t.id not in u.override
                   and selection.override_needed(selection.Trial(t.id, t.effect, t.variance, t.n, "low"),
                                                 est, result.get("n"), vocab_dir)]
    if unvalidated:
        u.flags.append(f"large trial(s) {', '.join(unvalidated)} contradict the review; RoB 2 not validated, "
                       "so no override: a person should look")
    if check is not None and check.usable:
        u.mode, u.incorporated = "repooled", len(new)
        u.pool = selection.repool(list(check.trials) + list(new), vocab_dir)
        u.flags.append(f"{len(new)} newer trial(s) added to the review's {len(check.trials)} "
                       f"and re-pooled ({u.pool.method})")
    else:
        u.mode, u.not_incorporated, u.direction = "not_incorporated", len(new), _direction(new, benefit_sign)
        u.flags.append(f"{len(new)} newer trial(s) not incorporated (the review prints no usable "
                       f"per-trial table), direction {u.direction}")
    if u.override:
        u.flags.append(f"large-trial override: {', '.join(u.override)} contradicts the review "
                       f"(rules.json override.large_trial_share_of_review_n)")
    return u


# ------------------------------------------------------------- newer trials (stage 4)

def _norm_unit(u) -> str:
    return (u or "").lower().replace(" ", "")


def trial_effect(rec: dict, outcome: str, result: dict, vocab_dir=None) -> tuple[Optional[selection.Trial], str]:
    """A newer trial's reconciled record -> one Trial on the index result's raw scale, or
    (None, reason). rec["arms"]: supplement and control numbers for this outcome, either
    {mean, sd, n} or {events, n}; rec["value_type"]: final | change
    (rules.json trials.outcome_measure_preference; result["value_type"]: the index review's
    own type when read); rec["rob_overall"] from v3.rob2."""
    from v3 import effects
    et = result.get("effect_type")
    pref = rules.rule("trials.outcome_measure_preference", vocab_dir)
    # The index review's own type (V3P v3.2, both readers agreeing), else the default.
    # The rule's note (Handbook 10.5.2): an MD pool may combine final values and change
    # scores; an SMD pool takes only the review's type.
    review_type = result.get("value_type") if pref["same_as_index_review"] else None
    want = review_type if review_type in ("final", "change") else pref["default"].removesuffix("_values")
    vt = rec.get("value_type")
    if vt not in ("final", "change"):
        return None, "the trial's value type (final or change) is not stated"
    if vt != want and et != "MD":
        return None, f"reports {vt}, the {et} pool takes {want} values"
    s, c = rec.get("supplement") or {}, rec.get("control") or {}
    try:
        if et in ("MD", "SMD"):
            if None in (s.get("mean"), s.get("sd"), s.get("n"), c.get("mean"), c.get("sd"), c.get("n")):
                return None, "arm mean, SD or N not printed"
            if et == "MD" and _norm_unit(rec.get("unit")) != _norm_unit(result.get("unit")):
                return None, f"unit {rec.get('unit')!r} differs from the review's {result.get('unit')!r}"
            fn = effects.md if et == "MD" else effects.smd
            e = fn(s["mean"], s["sd"], s["n"], c["mean"], c["sd"], c["n"])
            if result.get("convention") == "control_minus_supplement":
                e = effects.Effect(e.measure, -e.effect, e.variance, e.n)
        elif et == "RR":
            if None in (s.get("events"), s.get("n"), c.get("events"), c.get("n")):
                return None, "arm events or N not printed"
            e = effects.log_rr(s["events"], s["n"], c["events"], c["n"])
            if e is None:
                return None, "no events in either arm (no information)"
        else:
            return None, f"the review pools {et}; a trial's {et} is not recomputed from arm counts"
    except ValueError as err:
        return None, f"arm numbers unusable: {err}"
    return selection.Trial(rec["id"], e.effect, e.variance, e.n, rec.get("rob_overall")), ""


def newer(rec: dict, search_date: Optional[str], table_ids: set, vocab_dir=None) -> bool:
    """rules.json trials.window: first published after the review's last search date; with no
    date on either side, newer unless the review's own table lists it (registry id, or first
    author + year)."""
    if rules.rule("trials.window", vocab_dir) != "first_publication_after_index_search_date":
        raise ValueError("trials.window changed; update v3.trials.newer")
    pub = rec.get("published")
    if pub and search_date:
        return pub > search_date
    keys = {k for k in (rec.get("registry_id"), rec.get("author_year")) if k}
    return not (keys & table_ids)


def table_ids(rows: Sequence[dict]) -> set:
    ids = set()
    for r in rows:
        if r.get("registry_id"):
            ids.add(r["registry_id"])
        if r.get("trial") and r.get("year"):
            ids.add(f"{r['trial'].split()[0].lower()} {r['year']}")
    return ids
