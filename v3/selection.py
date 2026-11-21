"""
Index-review selection, review age, the large-trial override and the update
re-pool (docs/V3.md §4 steps 4-5; rules.json review.*, override.*, pooling.*).

Reviews are never pooled with each other: one index review per (outcome,
node), every other review is concordance.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import date
from typing import Optional, Sequence

from v3 import primitives, rules

NODE_RANK = {"same": 0, "contains": 1, "unknown": 2, "disjoint": 3}
DESIGN_RANK = {"rct_only": 0, None: 1, "includes_non_randomised": 2}


@dataclass
class Review:
    id: str                              # DOI or PMID
    critical_flaws: Optional[int]        # AMSTAR 2 critical domains failed; None = not assessed
    node_match: str                      # v3.nodes.match against the node
    search_date: Optional[str]           # ISO date of the last search
    k: int
    total_n: Optional[int] = None
    grade: Optional[str] = None          # the review's own GRADE for this outcome, if any
    traits_matched: int = 0              # the node's traits the offered result states (v3.nodes)
    designs: Optional[str] = None        # rct_only | includes_non_randomised | None (not stated)


@dataclass
class Selection:
    index: Optional[Review]
    adopt_grade: bool
    concordance: list = field(default_factory=list)
    refused: list = field(default_factory=list)   # (review id, reason)
    age_label: Optional[str] = None
    quality_unknown: bool = False                 # index chosen without an AMSTAR 2 assessment


def select(reviews: Sequence[Review], as_of: date, vocab_dir=None) -> Selection:
    gate = rules.rule("review.quality_gate", vocab_dir)
    order = rules.rule("review.index_selection_order", vocab_dir)
    if order != ["passes_quality_gate", "matches_node", "latest_search_date", "largest_k", "lowest_doi"]:
        raise ValueError("review.index_selection_order changed; update v3.selection.select")
    ok, unassessed, refused = [], [], []
    for r in reviews:
        if r.critical_flaws is None:
            if r.node_match in NODE_RANK:
                unassessed.append(r)
            else:
                refused.append((r.id, f"population {r.node_match} for this node"))
        elif r.critical_flaws > gate["max_critical_flaws_for_index"]:
            refused.append((r.id, f"{r.critical_flaws} critical flaws (critically low)"))
        elif r.node_match not in NODE_RANK:
            refused.append((r.id, f"population {r.node_match} for this node"))
        else:
            ok.append(r)
    quality_unknown = False
    if not ok and unassessed:
        # Founder 2026-11-09 (unknown facts -> incomplete): a review whose AMSTAR 2
        # domains could not be assessed may be the index only when no assessed
        # review qualifies; its GRADE is never adopted and the grade is incomplete.
        ok, quality_unknown = unassessed, True
    elif unassessed:
        refused.extend((r.id, "AMSTAR 2 not assessed; an assessed review qualifies") for r in unassessed)
    if not ok:
        return Selection(None, False, [r for r in reviews], refused)
    # matches_node: the match level, then how many of the node's traits the result
    # states (founder rule, 2026-11-13: a review that states the node's population
    # is a better match than one that leaves it unstated; vitamin D mortality).
    # Then randomised-only before not stated before including non-randomised studies
    # (founder 2026-11-13, vitamin D: a review pooling 1 RCT and 3 cohorts, N 5.8 M).
    ok.sort(key=lambda r: (NODE_RANK[r.node_match], -r.traits_matched, DESIGN_RANK.get(r.designs, 1),
                           -(date.fromisoformat(r.search_date).toordinal() if r.search_date else 0),
                           -r.k, r.id))
    idx = ok[0]
    adopt = (not quality_unknown and idx.grade is not None
             and idx.critical_flaws <= gate["max_critical_flaws_to_adopt_grade"])
    sel = Selection(idx, adopt, [r for r in reviews if r is not idx], refused, quality_unknown=quality_unknown)
    label_years = rules.rule("review.recent_years", vocab_dir)["label_older_than_years"]
    if idx.search_date:
        years = (as_of - date.fromisoformat(idx.search_date)).days / 365.25
        if years > label_years:
            sel.age_label = f"review searched {years:.1f} years ago (older than {label_years})"
    else:
        sel.age_label = "review search date not stated"
    return sel


@dataclass
class Trial:
    id: str
    effect: float            # benefit-positive, on the review's scale
    variance: float
    n: int
    rob_overall: Optional[str] = None   # RoB 2: low | some_concerns | high


def override_needed(trial: Trial, review_estimate: float, review_total_n: Optional[int],
                    vocab_dir=None) -> bool:
    """override.large_trial_share_of_review_n: a low-RoB trial with at least that share of the
    review's participants whose CI excludes the review's estimate -> human review."""
    share = rules.rule("override.large_trial_share_of_review_n", vocab_dir)
    if trial.rob_overall != "low" or not review_total_n or trial.n < share * review_total_n:
        return False
    half = 1.959963984540054 * math.sqrt(trial.variance)
    return not (trial.effect - half <= review_estimate <= trial.effect + half)


@dataclass
class Pool:
    estimate: float
    ci: tuple
    k: int
    total_n: int
    i2: Optional[float]
    method: str
    rob_high_weight_share: Optional[float]
    tau2: float = 0.0


def repool(trials: Sequence[Trial], vocab_dir=None) -> Pool:
    """pooling.ci_method: HK with the ad hoc floor (k >= 3), Wald (k = 2), the trial itself (k = 1)."""
    if not trials:
        raise ValueError("nothing to pool")
    if rules.rule("pooling.model", vocab_dir) != "reml":
        raise ValueError("pooling.model changed; update v3.selection.repool")
    ci_method = rules.rule("pooling.ci_method", vocab_dir)
    n = sum(t.n for t in trials)
    if len(trials) == 1:
        t = trials[0]
        h = 1.959963984540054 * math.sqrt(t.variance)
        share = None if t.rob_overall is None else float(t.rob_overall == "high")
        return Pool(t.effect, (t.effect - h, t.effect + h), 1, n, None, "single trial", share)
    hk = len(trials) >= 3 and ci_method["k_ge_3"] == "hartung_knapp_adhoc"
    res = primitives.random_effects_meta_analysis([t.effect for t in trials], [t.variance for t in trials],
                                                  confidence_level=0.95, use_hartung_knapp=hk)
    share = None
    if all(t.rob_overall is not None for t in trials):
        w = [1 / (t.variance + res.tau2) for t in trials]
        share = sum(wi for wi, t in zip(w, trials) if t.rob_overall == "high") / sum(w)
    return Pool(res.estimate, (res.ci_lower, res.ci_upper), len(trials), n, res.i2,
                "REML + Hartung-Knapp (ad hoc floor)" if hk else "REML + Wald", share, res.tau2)
