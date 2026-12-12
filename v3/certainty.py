"""
Certainty axis: simplified GRADE with the signed rules (docs/V3.md §4 step 6;
vocab/v3/rules.json certainty.*). Every change of level carries its reason; a
domain that cannot be assessed is listed as not assessed, never skipped.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

from v3 import rules
from v3.rules import LEVELS


@dataclass
class Evidence:
    """Facts the certainty rules read. None = not known (never guessed)."""
    design: str = "rct"                          # rct | observational | unknown (not stated / disputed)
    design_disputed: bool = False                # the two readers named different designs
    adopted_grade: Optional[str] = None          # a review's GRADE, adopted (D3)
    k: Optional[int] = 0                         # None: the review does not report it (never 0)
    total_n: Optional[int] = None
    total_n_range: Optional[tuple] = None        # (low, high), exact, when total_n is unknown
                                                 # (certainty.imprecision.n_bound)
    i2: Optional[float] = None                   # fraction, (Q - df)/Q
    opposite_directions: Optional[bool] = None
    rob_high_weight_share: Optional[float] = None
    rob_share_source: Optional[str] = None       # weights | weight_bound | count | review_grade
    rob_review_grade: Optional[str] = None       # not_serious | serious | very_serious: the index review's
                                                 # own GRADE RoB judgement (certainty.rob.review_grade_fallback)
    egger_p: Optional[float] = None
    funding: Optional[dict] = None               # {"small_maker_funded_share": x, "large_independent_trial": bool}
    form_rule: str = "reference"                 # reference | same_molecule | own | rule_a | rule_b | rule_c | unknown
    review_quality_unknown: bool = False         # the index review's AMSTAR 2 domains were not assessed
    dose: Optional[dict] = None                  # {"product": x, "trial_min": y} in active units
    population_match: str = "same"               # same | contains | unknown | disjoint
    observational_rr: Optional[float] = None      # for the large-effect upgrade
    observational_dose_response: bool = False


@dataclass
class Rating:
    level: str
    changes: list = field(default_factory=list)          # (domain, levels, reason)
    not_assessed: list = field(default_factory=list)     # (domain, reason): a needed fact is unreported
    notes: list = field(default_factory=list)            # (domain, reason): structurally not applicable
    excluded: Optional[str] = None                       # form rule (b): evidence unusable

    @property
    def complete(self) -> bool:
        """certainty.not_assessed_policy: a grade with an unassessed domain is incomplete."""
        return not self.not_assessed

    def as_dict(self):
        return {"level": self.level, "changes": self.changes, "not_assessed": self.not_assessed,
                "notes": self.notes, "excluded": self.excluded, "complete": self.complete}


def _start(ev: Evidence, vocab_dir) -> tuple[int, list]:
    if ev.adopted_grade is not None:
        adopt = rules.rule("certainty.start.adopt_review_grade", vocab_dir)
        if not adopt["adopt"]:
            raise ValueError("adopting a review's GRADE is switched off")
        return LEVELS.index(ev.adopted_grade), [("start", 0, f"adopted the review's GRADE ({ev.adopted_grade})")]
    # unknown starts as randomised (the reviews' usual inclusion rule) but is never
    # silent: rate() records it as not assessed, so the grade stays incomplete.
    key = "certainty.start.observational" if ev.design == "observational" else "certainty.start.rct"
    label = {"rct": "rct", "observational": "includes non-randomised studies",
             "unknown": "rct assumed (designs not stated)"}[ev.design]
    return LEVELS.index(rules.rule(key, vocab_dir)), [("start", 0, label)]


def _indirectness(ev: Evidence, r: Rating, vocab_dir) -> int:
    down = 0
    form = rules.rule("certainty.indirectness.form", vocab_dir)
    if ev.form_rule in ("reference", "same_molecule", "own"):
        pass
    elif ev.form_rule == "unknown":
        r.not_assessed.append(("indirectness: form", "the review does not state the forms pooled"))
    elif ev.form_rule == "rule_b":
        r.excluded = "form rule (b): another molecule or prodrug, graded only on its own trials"
    elif ev.form_rule in ("rule_a", "rule_c"):
        d = form[ev.form_rule]
        down += -d
        r.changes.append(("indirectness: form", d, f"evidence from another form, {ev.form_rule}"))
    else:
        raise ValueError(f"unknown form rule {ev.form_rule!r}")

    if ev.dose is None:
        r.notes.append(("indirectness: dose", "no product dose given (generic grade)"))
    else:
        p, lo = ev.dose["product"], ev.dose["trial_min"]
        if p < 0.5 * lo:
            r.changes.append(("indirectness: dose", "very_low",
                              f"product dose {p} below half the trials' minimum {lo}"))
            return 99  # sets the level, not a decrement (dose_below_half_min); outside the cap
        elif p < lo:
            d = rules.rule("certainty.indirectness.dose_below_min", vocab_dir)
            down += -d
            r.changes.append(("indirectness: dose", d, f"product dose {p} below the trials' minimum {lo}"))

    if ev.population_match == "disjoint":
        d = rules.rule("certainty.indirectness.population_mismatch", vocab_dir)
        down += -d
        r.changes.append(("indirectness: population", d, "evidence borrowed from a neighbouring node"))
    elif ev.population_match == "unknown":
        # Founder 2026-11-10: readers disagree on a trait the node specifies. Since
        # 2026-12-12 v3.reviews never grades a node from such a result (disputed_axis);
        # kept so a caller that passes 'unknown' still gets an incomplete grade, never a clean one.
        r.not_assessed.append(("indirectness: population", "the two readers disagree on the population"))
    elif ev.population_match not in ("same", "contains"):
        raise ValueError(f"unknown population match {ev.population_match!r}")
    cap = -rules.rule("certainty.indirectness.cap", vocab_dir)
    if down > cap:
        r.changes.append(("indirectness: cap", down - cap, f"indirectness capped at -{cap} in total"))
        down = cap
    return down


def _imprecision(ev: Evidence, crosses: Optional[bool], r: Rating, vocab_dir) -> int:
    ois = rules.rule("certainty.imprecision.ois_participants", vocab_dir)
    very = rules.rule("certainty.imprecision.very_serious_participants", vocab_dir)
    single = rules.rule("certainty.imprecision.single_trial_levels", vocab_dir)
    penalties = []
    if crosses is None:
        r.not_assessed.append(("imprecision: CI", "no CI"))
    elif crosses:
        penalties.append((1, "CI crosses a magnitude boundary (0.5 M or M)"))
    def by_n(n, said):
        """The participant penalties for a total N of n, and the not-assessed notes."""
        pens, na = [], []
        if n < very:
            pens.append((2, f"total N {said} < {very}"))
        elif n < ois:
            pens.append((1, f"total N {said} < {ois}"))
        if ev.k == 1 and n < single["applies_when_total_n_below"]:
            pens.append((-single["levels"], f"single trial of {said} participants"))
        elif ev.k is None and n < single["applies_when_total_n_below"]:
            na.append(("imprecision: single trial", "number of trials not reported"))
        return pens, na

    if ev.total_n is not None:
        pens, na = by_n(ev.total_n, ev.total_n)
        penalties += pens
        r.not_assessed += na
    elif ev.total_n_range is not None:
        # certainty.imprecision.n_bound: the penalty only falls as N rises, so the two ends of
        # the exact range bound every possible answer; decided when both ends give the same.
        lo, hi = ev.total_n_range
        said = f"between {lo} and {hi}"
        (p_lo, na_lo), (p_hi, na_hi) = by_n(lo, said), by_n(hi, said)
        worst = lambda ps: max([p[0] for p in penalties + ps], default=0)
        n_only = lambda ps: max([p[0] for p in ps], default=0)
        if bool(na_lo) != bool(na_hi):
            r.not_assessed.append(("imprecision: participants",
                                   f"total N {said} (a trial has several lines): not decided"))
        elif n_only(p_lo) == n_only(p_hi):
            # Same participant penalty at both ends: it holds for every N in the range.
            penalties += [max(p_lo)] if p_lo else []
            r.not_assessed += na_lo
        elif worst(p_lo) == worst(p_hi):
            # The ends differ, but the CI rule already gives the worse level: N cannot change it.
            r.not_assessed += na_lo
        else:
            r.not_assessed.append(("imprecision: participants",
                                   f"total N {said} (a trial has several lines): not decided"))
    else:
        r.not_assessed.append(("imprecision: participants", "total N not reported"))
    if not penalties:
        return 0
    worst = max(penalties)  # the worse applies, never the sum (ci_rule note)
    r.changes.append(("imprecision", -worst[0], worst[1]))
    return worst[0]


def rate(ev: Evidence, crosses: Optional[bool], vocab_dir=None) -> Rating:
    """GRADE level for the evidence. `crosses`: whether the CI crosses a magnitude
    boundary (magnitude.crosses_boundary), None when there is no CI."""
    start, changes = _start(ev, vocab_dir)
    r = Rating(level=LEVELS[start], changes=changes)
    down = 0
    if ev.review_quality_unknown:
        r.not_assessed.append(("review quality (AMSTAR 2)", "critical domains not assessed"))
    if ev.adopted_grade is None and ev.design == "unknown":
        r.not_assessed.append(("study design", "the two readers disagree on the designs pooled"
                               if ev.design_disputed else "the review does not state that it pooled only randomised trials"))

    if ev.adopted_grade is None:
        # risk of bias
        share = rules.rule("certainty.rob.high_risk_weight_share", vocab_dir)
        fb = rules.rule("certainty.rob.review_grade_fallback", vocab_dir)
        if ev.rob_high_weight_share is None and ev.rob_review_grade in fb and fb["use"]:
            step = fb[ev.rob_review_grade]
            why = (f"the index review's own GRADE: risk of bias {ev.rob_review_grade.replace('_', ' ')} "
                   "(no per-trial RoB printed in text or figures)")
            r.notes.append(("risk of bias", why))
            if step:
                down -= step
                r.changes.append(("risk of bias", step, why))
        elif ev.rob_high_weight_share is None:
            r.not_assessed.append(("risk of bias", "per-trial RoB 2 not available"))
        else:
            what = ("of the trials (by count; no per-trial weights printed)" if ev.rob_share_source == "count"
                    else "of the weight (the heaviest trials' RoB known; the rest cannot change the "
                         "answer, certainty.rob.weight_bound)" if ev.rob_share_source == "weight_bound"
                    else "of the weight")
            if ev.rob_share_source == "weight_bound":
                r.notes.append(("risk of bias", f"{ev.rob_high_weight_share:.0%} {what} at high risk"))
            if ev.rob_share_source == "count":
                r.notes.append(("risk of bias", f"{ev.rob_high_weight_share:.0%} {what} at high risk"))
            if ev.rob_high_weight_share > share:
                down += 1
                r.changes.append(("risk of bias", -1, f"{ev.rob_high_weight_share:.0%} {what} at high risk"))
        # inconsistency
        min_k = rules.rule("certainty.inconsistency.min_k", vocab_dir)
        if ev.k is not None and ev.k < min_k["opposite_directions"]:
            r.notes.append(("inconsistency", f"fewer than {min_k['opposite_directions']} trials"))
        else:
            thr = rules.rule("certainty.inconsistency.i2_threshold", vocab_dir)
            use_i2 = ev.k is None or ev.k >= min_k["i2"]   # an I^2 printed by the review is used
            reasons = []
            if use_i2 and ev.i2 is not None and ev.i2 > thr:
                reasons.append(f"I^2 {ev.i2:.0%} > {thr:.0%}")
            if ev.opposite_directions:
                reasons.append("trials significant in opposite directions")
            if ev.opposite_directions is None and (not use_i2 or ev.i2 is None):
                r.not_assessed.append(("inconsistency", "I^2 / per-trial directions not reported"
                                       if use_i2 else "per-trial directions not reported (I^2 not used below 3 trials)"))
            if reasons:
                down += 1
                r.changes.append(("inconsistency", -1, "; ".join(reasons)))
        # imprecision
        down += _imprecision(ev, crosses, r, vocab_dir)
        # publication / funding bias (not stacked)
        pb = []
        egger_min_k = rules.rule("certainty.publication_bias.egger_min_k", vocab_dir)
        if ev.egger_p is not None and ev.k is None:
            r.not_assessed.append(("publication bias", "Egger p reported but the number of trials is not"))
        elif ev.egger_p is not None and ev.k >= egger_min_k \
                and ev.egger_p < rules.rule("certainty.publication_bias.egger_alpha", vocab_dir):
            pb.append(f"Egger p = {ev.egger_p}")
        if ev.funding is not None:
            share = rules.rule("certainty.funding_bias.maker_funded_share", vocab_dir)
            if ev.funding["small_maker_funded_share"] > share and not ev.funding["large_independent_trial"]:
                pb.append("small trials mostly maker-funded, no large independent trial")
        if pb:
            down += 1
            r.changes.append(("publication / funding bias", -1, "; ".join(pb)))
        # upgrades: observational only (certainty.upgrade.rct_allowed is false)
        if ev.design == "observational":
            big = rules.rule("certainty.upgrade.large_effect_rr", vocab_dir)
            large = ev.observational_rr is not None and (ev.observational_rr > big["above"]
                                                         or ev.observational_rr < big["below"])
            if large or ev.observational_dose_response:
                down -= 1
                r.changes.append(("upgrade", +1, "large effect or dose-response gradient (observational)"))
        elif rules.rule("certainty.upgrade.rct_allowed", vocab_dir):
            raise NotImplementedError("RCT upgrades are not part of the signed rules")

    down += _indirectness(ev, r, vocab_dir)
    idx = min(len(LEVELS) - 1, max(0, start + down))
    r.level = LEVELS[idx]
    return r
