"""
The warnings that travel with every v3 grade the app shows (docs/V3.md §13). Deterministic.

v3 is shown before it is validated (vocab/v3/display.json display.policy, founder
2026-11-23), so every response says how far from ready it is: method flags on every
response, grade flags on each record. A flag is {code, level, text}; levels are
info < warning < caution. The catalogue (every code) is listed in docs/V3.md §13.
"""
from __future__ import annotations

from typing import Optional

from v3 import rules

LEVELS = ("info", "warning", "caution")

METHOD_FLAGS = [
    {"code": "method_draft", "level": "caution",
     "text": "Evidence method v3 is a draft: it has not passed its held-out validation."},
    {"code": "ai_assessed", "level": "warning",
     "text": "Papers are read by AI models and graded by code; no human has signed these grades."},
    {"code": "rob_partial", "level": "warning",
     "text": "Risk of bias comes from the reviews' own judgements; our own trial-by-trial risk-of-bias "
             "reading is not yet accurate enough to use."},
    {"code": "safety_not_built", "level": "warning",
     "text": "Safety (upper limits, interactions, who should avoid it) is not assessed in these grades."},
    {"code": "dose_generic", "level": "info",
     "text": "Grades are for the ingredient and form, not for this product's dose: trial doses are not "
             "compared yet."},
]


def _flag(code: str, level: str, text: str) -> dict:
    assert level in LEVELS
    return {"code": code, "level": level, "text": text}


def _overlap(a, b) -> bool:
    return a[0] <= b[1] and b[0] <= a[1]


def concordance_conflicts(result: Optional[dict], concordance: list) -> list:
    """Other passing reviews of the same effect type whose CI does not overlap the index's."""
    if not result or result.get("ci_low") is None or result.get("ci_high") is None:
        return []
    ci = sorted((result["ci_low"], result["ci_high"]))
    out = []
    for c in concordance or []:
        cc = c.get("ci") or [None, None]
        if c.get("effect_type") != result.get("effect_type") or None in cc:
            continue
        if not _overlap(ci, sorted(cc)):
            out.append(c)
    return out


def watch_items(review: Optional[str], outcome: str, node: str) -> list:
    """display.json watch.* items that apply to this (index review, outcome, node)."""
    from v3 import vocab
    out = []
    for key, it in sorted(vocab.load("display")["items"].items()):
        if not key.startswith("watch."):
            continue
        w = rules.item("display", key)
        if w["review"] != review:
            continue
        if w.get("outcomes") and outcome not in w["outcomes"]:
            continue
        if w.get("nodes") and node not in w["nodes"]:
            continue
        out.append(_flag(key, w["level"], w["text"]))
    return out


def grade_flags(node_grade: dict, record: dict, form: Optional[dict]) -> list:
    """Flags for one record (the run's, or v3.product's re-grade) of a stored grade."""
    out = []
    label, status = record.get("label"), record.get("status")
    cert = record.get("certainty") or {}
    if node_grade.get("index") is None:
        out.append(_flag("not_gradable", "info",
                         "No usable systematic review for this group: not graded. This is not the same "
                         "as 'does not work'."))
        return out
    if label == "no_evidence" and not cert:
        why = "; ".join(record.get("flags") or []) or "excluded"
        out.append(_flag("excluded", "warning", f"Not graded for this product: {why}."))
    if status == "incomplete":
        missing = "; ".join(f"{d} ({why})" for d, why in cert.get("not_assessed") or [])
        cautious = record.get("letter_if_unknowns_downgraded")
        tail = (" Counting every missing part against it, the evidence would be too uncertain for a letter."
                if cautious == "?" else
                f" Counting every missing part against it, the grade would be at most {cautious}." if cautious else "")
        out.append(_flag("incomplete", "caution", f"Incomplete: could not assess {missing}.{tail}"))
    if status == "human_review":
        out.append(_flag("human_review", "caution",
                         "A large, low-risk newer trial contradicts the review: waiting for human review."))
    if form and form.get("product_rule") == "unknown":
        out.append(_flag("form_not_in_vocab", "warning",
                         "This product's form is not in the v3 form list, so form match is not assessed."))
    result = node_grade.get("result") or {}
    if result.get("is_subgroup"):
        out.append(_flag("subgroup_index", "info",
                         "The estimate is a subgroup of the source review, not its main result."))
    t = node_grade.get("trials") or {}
    if t.get("not_incorporated"):
        out.append(_flag("newer_trials_not_incorporated", "warning",
                         f"{t['not_incorporated']} trial(s) published after the review are not included "
                         f"(direction: {t.get('direction') or 'unknown'})."))
    n = len(concordance_conflicts(result, node_grade.get("concordance") or []))
    if n:
        out.append(_flag("concordance_conflict", "warning",
                         f"{n} other review(s) report a result whose confidence interval does not overlap "
                         "this one; whether different populations, forms or methods explain it is not "
                         "yet assessed."))
    out.extend(watch_items(node_grade.get("index"), node_grade["outcome"], node_grade["node"]))
    return out
