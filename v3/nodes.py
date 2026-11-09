"""
Population-node matching (docs/V3.md §4; vocab/v3/nodes.json match_rules, D1).

A node and an evidence population are dicts over the axes in nodes.json
(sex, training, age_band, nutrient_status, health [+ condition]). A missing
axis is 'mixed'. Matching never refuses a trial for its population; it says how
direct the evidence is.
"""
from __future__ import annotations

from v3 import rules

AXES = ("sex", "training", "age_band", "nutrient_status", "health")


def _axis(pop: dict, axis: str) -> str:
    return pop.get(axis) or "mixed"


def match(evidence: dict, node: dict) -> str:
    """same | contains | disjoint | excluded.

    excluded: a disease population used for a healthy node or another disease
    (match_rules.disease_population)."""
    rules.item("nodes", "match_rules")  # fails closed if unsigned
    e_health, n_health = _axis(evidence, "health"), _axis(node, "health")
    if e_health == "condition":
        if n_health != "condition" or evidence.get("condition") != node.get("condition"):
            return "excluded"
    elif n_health == "condition" and e_health == "healthy":
        return "excluded"
    result = "same"
    for axis in AXES:
        if axis == "health":
            continue
        e, n = _axis(evidence, axis), _axis(node, axis)
        if axis == "nutrient_status" and n == "deficient" and e != "deficient":
            return "disjoint"            # match_rules.deficient_node_direct_only_from
        if e == n or n == "mixed":
            continue
        if e == "mixed":
            result = "contains"          # mixed trial population containing the node: direct
            continue
        return "disjoint"                # both specific and different
    return result


def direct_enough(n_direct_trials: int, has_index_review: bool) -> bool:
    """match_rules.direct_evidence_sufficient_when: an index review, or >= 2 direct trials."""
    rules.item("nodes", "match_rules")
    return has_index_review or n_direct_trials >= 2


def unconfirmed_difference(letters_by_node: dict, interaction_tested: bool) -> bool:
    """match_rules.unconfirmed_difference_flag: nodes' letters differ, no interaction test."""
    return len(set(letters_by_node.values())) > 1 and not interaction_tested
