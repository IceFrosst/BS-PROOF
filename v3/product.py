"""
A stored v3 grade, re-graded for a scanned product's form (docs/V3.md §13). Deterministic.

A run grades the reference product (v3.reviews.grade_node). The app scans a real product,
so the form indirectness is taken again for that product's form, from the grade inputs the
run stored next to each record (NodeGrade.inputs); every other part is unchanged.

rules.json product.form_match (Claude per founder rule 2026-10-28): the effective form rule
is the worse of the product form's own rule (forms.json, against the reference form) and
the rule of the forms the evidence pooled; when the evidence pooled only the product's own
form, there is no form penalty. A product form not in forms.json is 'unknown' (the grade
is incomplete). The product dose is not assessed: v3 extracts no trial dose range yet.
"""
from __future__ import annotations

import copy
import json
import re
from typing import Optional

from v3 import grade as grading
from v3 import rules
from v3.certainty import Evidence
from v3.reviews import norm

ORDER = ["reference", "same_molecule", "rule_a", "rule_c", "unknown", "rule_b"]


def form_ids(ingredient: str, forms: list[str]) -> Optional[set]:
    """forms.json ids of the forms a result names, or None when any one is not matched
    exactly once (the same matching as v3.reviews._form_rule)."""
    fv = rules.item("forms", ingredient)
    labels = {fid: set(fid.split("_")) for fid in fv["forms"]}
    out = set()
    for text in forms:
        words = set(re.findall(r"[a-z0-9]+", norm(text)))
        hits = [fid for fid, lw in labels.items() if lw <= words or (words and words <= lw)]
        if len(hits) != 1:
            return None
        out.add(hits[0])
    return out or None


def product_rule(ingredient: str, product_form: Optional[str]) -> str:
    fv = rules.item("forms", ingredient)
    if fv["reference_form"] is None:
        return "own"
    f = fv["forms"].get(product_form or "")
    return f["rule"] if f else "unknown"


def effective_rule(ingredient: str, product_form: Optional[str], evidence_rule: str,
                   evidence_forms: list[str]) -> str:
    if rules.rule("product.form_match") != "worse_of_product_and_evidence":
        raise ValueError("product.form_match: unknown signed value")
    p = product_rule(ingredient, product_form)
    if p == "own" or evidence_rule == "own":
        return "own"
    if form_ids(ingredient, evidence_forms) == {product_form}:
        return "reference"          # the evidence is the product's own form only
    return max(p, evidence_rule, key=ORDER.index)


def _input(d: dict) -> grading.GradeInput:
    d = copy.deepcopy(d)
    ev = d.pop("evidence")
    if ev.get("total_n_range") is not None:
        ev["total_n_range"] = tuple(ev["total_n_range"])
    if d.get("ci") is not None:
        d["ci"] = tuple(d["ci"])
    return grading.GradeInput(**d, evidence=Evidence(**ev))


def regrade(inputs: dict, form_rule: Optional[str] = None) -> dict:
    """The record from its stored inputs; with form_rule, that form indirectness instead."""
    inp = _input(inputs["grade_input"])
    if form_rule is not None:
        inp.evidence.form_rule = form_rule
    rec = grading.grade(inp).as_dict()
    rec["flags"].extend(inputs["extra_flags"])
    if inputs.get("status_override"):
        rec["status"] = inputs["status_override"]
    return json.loads(json.dumps(rec))     # as a run JSON stores it (tuples as lists)


def for_product(ingredient: str, node_grade: dict, product_form: Optional[str]) -> dict:
    """One stored grade (a run's `grades` entry) for a product of this form:
    {"record", "form": {product_form, product_rule, evidence_rule, effective_rule}}."""
    inputs = node_grade.get("inputs")
    if not inputs:
        return {"record": node_grade["record"], "form": None}
    ev_rule = inputs["grade_input"]["evidence"]["form_rule"]
    ev_forms = (node_grade.get("result") or {}).get("forms") or []
    eff = effective_rule(ingredient, product_form, ev_rule, ev_forms)
    return {"record": regrade(inputs, eff),
            "form": {"product_form": product_form, "product_rule": product_rule(ingredient, product_form),
                     "evidence_rule": ev_rule, "effective_rule": eff}}
