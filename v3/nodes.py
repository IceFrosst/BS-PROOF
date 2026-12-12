"""
Population-node matching (docs/V3.md §4; vocab/v3/nodes.json match_rules, D1).

A node and an evidence population are dicts over the axes in nodes.json
(sex, training, nutrient_status, health [+ condition]) plus age, which is
numeric: a node has "age": [min, max] (max None = open), a population has
age_min / age_max as the review prints them (founder 2026-11-10: readers copy the
numbers, code decides the match; band rounding by the model caused 42 of 73 reader
disagreements), or only age_mean (placed by nodes.json age_mean_older_cut). A missing axis is 'mixed' (nodes.json unknown_axis). An axis the
two readers disagree on is listed in population["disputed"]: unknown, which is
NOT mixed. Matching never refuses a trial for its population; it says how
direct the evidence is.
"""
from __future__ import annotations

from typing import Optional

from v3 import rules

AXES = ("sex", "training", "nutrient_status", "health")
ALL_AXES = AXES + ("age",)


def _axis(pop: dict, axis: str) -> str:
    return pop.get(axis) or "mixed"


def _age_range(pop: dict) -> Optional[tuple]:
    lo, hi = pop.get("age_min"), pop.get("age_max")
    if lo is None and hi is None:
        # Only a mean printed (nodes.json age_mean_older_cut, founder 2026-11-17): a
        # mean at or above the cut places the result at [cut, open); a lower mean
        # does not bound the range and stays not stated. Trigger: creatine run
        # 20261114_163639 graded women 18-54 from postmenopausal women, mean age ~62.
        mean = pop.get("age_mean")
        cut = rules.item("nodes", "age_mean_older_cut")
        if mean is not None and mean >= cut:
            return (cut, float("inf"))
        return None                       # not stated: mixed (unknown_axis)
    return (0 if lo is None else lo, float("inf") if hi is None else hi)


def age_match(evidence: dict, node: dict) -> str:
    """same: the population's range lies inside the node's; contains: they overlap
    (a mixed population including the node); disjoint: no overlap, or they meet only at
    the boundary year (nodes.json age_edge, founder 2026-12-12: '3 months to 18 years'
    is not the 18+ node; vitamin C run 20261212_150640)."""
    if not node.get("age"):
        return "same"
    lo, hi = node["age"]
    n = (lo, float("inf") if hi is None else hi)
    e = _age_range(evidence)
    if e is None:
        return "contains"
    if e[0] >= n[0] and e[1] <= n[1]:
        return "same"
    if e[1] < n[0] or e[0] > n[1]:
        return "disjoint"
    rules.item("nodes", "age_edge")       # signed, or grading stops (fails closed)
    if e[1] == n[0] or e[0] == n[1]:
        return "disjoint"
    return "contains"


def axis_matches(evidence: dict, node: dict) -> dict:
    """Per axis: same | contains | disjoint | unknown (disputed by the readers)."""
    disputed = set(evidence.get("disputed") or ())
    out = {}
    for axis in AXES:
        e, n = _axis(evidence, axis), _axis(node, axis)
        if n == "mixed":
            out[axis] = "same"
        elif axis in disputed:
            out[axis] = "unknown"
        elif axis == "nutrient_status" and n == "deficient" and e != "deficient":
            out[axis] = "disjoint"        # match_rules.deficient_node_direct_only_from
        elif e == n:
            out[axis] = "same"
        elif e == "mixed":
            out[axis] = "contains"        # mixed population containing the node: direct
        else:
            out[axis] = "disjoint"        # both specific and different
    out["age"] = ("unknown" if node.get("age") and "age" in disputed
                  else age_match(evidence, node))
    return out


def same_condition(evidence: dict, node: dict) -> bool:
    """Is the evidence's disease population the node's? A node names its condition either
    exactly ('condition': 'hypertension', compared as printed) or by words
    ('condition_terms': ['insomnia'], 'condition_not': ['pregnan']): every name the readers
    gave must contain one term and no excluded one. Readers word a condition freely
    ('nocturnal leg cramps', 'idiopathic leg cramps'); when the two disagree on the wording
    both are kept in 'conditions' (v3.reviews.merge_population) and both must match, so a
    match never rests on one reader. Proposed 2026-12-12 with magnesium's per-outcome nodes."""
    names = [evidence["condition"]] if evidence.get("condition") else list(evidence.get("conditions") or [])
    names = [str(n).strip().lower() for n in names if n and str(n).strip()]
    if not names:
        return False
    terms = [t.lower() for t in node.get("condition_terms") or []]
    if not terms:
        return node.get("condition") is not None and len(names) == 1 and evidence.get("condition") == node.get("condition")
    nots = [t.lower() for t in node.get("condition_not") or []]
    return all(any(t in n for t in terms) and not any(x in n for x in nots) for n in names)


def match(evidence: dict, node: dict) -> str:
    """same | contains | unknown | disjoint | excluded.

    excluded: a disease population used for a healthy node or another disease
    (match_rules.disease_population). unknown: the readers disagree on an axis the
    node specifies (match_rules.disputed_axis: the result gives that node no grade)."""
    rules.item("nodes", "match_rules")  # fails closed if unsigned
    if "health" not in set(evidence.get("disputed") or ()):
        e_health, n_health = _axis(evidence, "health"), _axis(node, "health")
        if e_health == "condition":
            if n_health != "condition" or not same_condition(evidence, node):
                return "excluded"
        elif n_health == "condition" and e_health == "healthy":
            return "excluded"
    per = axis_matches(evidence, node)
    for level in ("disjoint", "unknown", "contains"):
        if level in per.values():
            return level
    return "same"


def traits_matched(evidence: dict, node: dict) -> int:
    """How many of the node's specific axes the population matches exactly."""
    per = axis_matches(evidence, node)
    specific = [a for a in AXES if _axis(node, a) != "mixed"] + (["age"] if node.get("age") else [])
    return sum(1 for a in specific if per[a] == "same" and
               (a == "age" and _age_range(evidence) is not None or a != "age" and _axis(evidence, a) == _axis(node, a)))


def unstated_axes(evidence: dict, node: dict) -> list:
    """The node's specific axes the population does not state at all (not 'mixed' as
    printed, not disputed). unknown_axis counts them as mixed, so the evidence is
    direct; founder 2026-11-10: keep that, but flag every grade that rests on it."""
    disputed = set(evidence.get("disputed") or ())
    out = [a for a in AXES if _axis(node, a) != "mixed" and not evidence.get(a) and a not in disputed]
    if node.get("age") and _age_range(evidence) is None and "age" not in disputed:
        out.append("age")
    return out


def direct_enough(n_direct_trials: int, has_index_review: bool) -> bool:
    """match_rules.direct_evidence_sufficient_when: an index review, or >= 2 direct trials."""
    rules.item("nodes", "match_rules")
    return has_index_review or n_direct_trials >= 2


def unconfirmed_difference(letters_by_node: dict, interaction_tested: bool) -> bool:
    """match_rules.unconfirmed_difference_flag: nodes' letters differ, no interaction test."""
    return len(set(letters_by_node.values())) > 1 and not interaction_tested
