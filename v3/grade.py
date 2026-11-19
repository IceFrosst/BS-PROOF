"""
The v3 letter for one (ingredient, form, dose, outcome, population node)
(docs/V3.md §4 steps 6-8). Certainty x magnitude -> letter through the signed
matrix; no weights, no averaging. A letter never travels without its parts
(CLAUDE.md invariant 8): the record carries estimate, CI, k, N, certainty,
every change of level with its reason, flags, and the rule-set hash.
"""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Optional

from v3 import certainty, magnitude, rules
from v3.certainty import Evidence


@dataclass
class GradeInput:
    outcome: str
    scale: str                              # natural | smd | ratio
    estimate: Optional[float] = None        # natural: raw units; smd: benefit-positive; ratio: the ratio
    ci: Optional[tuple] = None
    ratio_type: Optional[str] = None        # rr | hr | or (ratio scale)
    control_risk: Optional[float] = None    # for OR -> RR (measures.or_to_rr)
    event: str = "unwanted"                 # ratio scale: unwanted | wanted (outcomes.json)
    evidence: Evidence = field(default_factory=Evidence)
    only_preclinical: bool = False          # labels.non_letter: no_clinical_evidence
    registered_without_results: bool = False  # labels.non_letter: evidence_pending


@dataclass
class GradeRecord:
    letter: Optional[str]                   # A B C D F ?, or None with a label
    label: Optional[str]                    # no_clinical_evidence | evidence_pending | no_evidence
    category: Optional[str]
    certainty: Optional[dict]
    estimate_benefit_positive: Optional[float]
    ci_benefit_positive: Optional[tuple]
    scale: Optional[dict]
    k: int
    total_n: Optional[int]
    flags: list
    ruleset: str
    status: str = "complete"                # complete | incomplete (certainty.not_assessed_policy) | human_review (override.status)
    letter_if_unknowns_downgraded: Optional[str] = None

    def as_dict(self):
        return asdict(self)


def _no_letter(inp: GradeInput, label: str, flags: list, vocab_dir) -> GradeRecord:
    return GradeRecord("?", label, None, None, None, None, None, inp.evidence.k,
                       inp.evidence.total_n, flags, rules.ruleset_hash(vocab_dir))


def _oriented(inp: GradeInput, flags: list, vocab_dir):
    lo, hi = inp.ci
    if inp.scale == "ratio":
        r, rlo, rhi = inp.estimate, lo, hi
        if inp.ratio_type == "or":
            if inp.control_risk is not None:
                r, rlo, rhi = (magnitude.or_to_rr(x, inp.control_risk) for x in (r, rlo, rhi))
                flags.append(f"odds ratio converted to risk ratio at control risk {inp.control_risk:.3f}")
            else:
                flags.append("odds ratio sized as printed (no control-arm risk)")
        return magnitude.benefit_positive_ratio(r, rlo, rhi, inp.event)
    if inp.scale == "natural":
        d = magnitude.natural_direction(inp.outcome, vocab_dir)
        a, b = d * lo, d * hi
        return d * inp.estimate, min(a, b), max(a, b)
    return inp.estimate, lo, hi


def grade(inp: GradeInput, vocab_dir=None) -> GradeRecord:
    labels = rules.rule("labels.non_letter", vocab_dir)
    flags: list = []
    ev = inp.evidence
    if inp.only_preclinical:
        return _no_letter(inp, "no_clinical_evidence", [labels["no_clinical_evidence"]], vocab_dir)
    if ev.k == 0 or inp.estimate is None:
        label = "evidence_pending" if inp.registered_without_results else "no_evidence"
        return _no_letter(inp, label, ["no graded evidence: not the same as 'does not work'"], vocab_dir)

    from v3.vocab import UnsignedRule
    try:
        sc = magnitude.scale_for(inp.outcome, inp.scale, vocab_dir)
        est, lo, hi = _oriented(inp, flags, vocab_dir)
    except UnsignedRule as e:
        # No signed MID (or direction): only a Very low rating may still grade ('?' whatever the size).
        sc, est, lo, hi = None, None, None, None
        flags.append(f"magnitude not assessed: {e}")
    crosses = magnitude.crosses_boundary(lo, hi, sc) if sc else None
    rating = certainty.rate(ev, crosses, vocab_dir)
    if rating.excluded:
        return _no_letter(inp, "no_evidence", [rating.excluded], vocab_dir)

    cat = magnitude.category(est, lo, hi, sc) if sc else None
    if sc and magnitude.harm_flag(est, hi, sc):
        flags.append("harm: the estimate is a relevant harm (shown in the safety lane)")
    matrix = rules.rule("matrix", vocab_dir)
    if cat is None:
        if rating.level != "very_low":
            raise UnsignedRule("no signed MID for this outcome; only a Very low rating can grade without it")
        letter = "?"
    else:
        letter = matrix[rating.level][cat]
        bn = rules.rule("magnitude.borrowed_negative", vocab_dir)
        if ev.population_match == "disjoint" and cat in bn["categories"]:
            letter = bn["letter"]
            flags.append(f"{cat} result borrowed from another population: not shown in this one")
    status, sens = "complete", None
    if not rating.complete:
        policy = rules.rule("certainty.not_assessed_policy", vocab_dir)
        status = policy["letter_status"]
        if cat is not None:
            from v3.rules import LEVELS
            i = min(len(LEVELS) - 1, LEVELS.index(rating.level)
                    - policy["sensitivity_levels_per_unknown_domain"] * len(rating.not_assessed))
            sens = matrix[LEVELS[i]][cat]
        flags.append(f"incomplete: {len(rating.not_assessed)} domain(s) not assessed; not publishable")
    return GradeRecord(letter, None, cat, rating.as_dict(), est, None if sc is None else (lo, hi),
                       None if sc is None else asdict(sc), ev.k, ev.total_n, flags,
                       rules.ruleset_hash(vocab_dir), status, sens)


def publishable(rec: GradeRecord, vocab_dir=None) -> bool:
    """The publication gate (M7 grade card, grades_live): incomplete grades never go live."""
    if rec.status == "complete":
        return True
    if rec.status == rules.rule("override.status", vocab_dir):
        return False          # a large-trial override waits for a person's sign-off
    return bool(rules.rule("certainty.not_assessed_policy", vocab_dir)["publishable"])


def input_from_golden(e: dict) -> GradeInput:
    g = dict(e["grader_input"])
    ev = Evidence(**g.pop("evidence", {}))
    if "ci" in g and g["ci"] is not None:
        g["ci"] = tuple(g["ci"])
    return GradeInput(evidence=ev, **g)


def letter_for_golden(e: dict) -> str:
    """tests/test_v3_goldens.py: the letter for a golden's structured input."""
    return grade(input_from_golden(e)).letter
