"""
A newer trial's two readings -> verified, reconciled records the trial layer uses
(docs/V3.md §12 stage 4; milestone M4). Deterministic: the models copy numbers and
answer RoB 2 signalling questions with quotes (v3_extract/agents.py), this module
checks every copied number against its quote, keeps only what both readers agree
on (CLAUDE.md invariant 9), applies the RoB 2 decision trees (v3.rob2), and
reduces each trial to ONE result per outcome (CLAUDE.md "one effect per trial per
outcome, by a fixed order").

Output records feed v3.reviews.grade_node(new_trials=...), which turns them into
effects (v3.trials.trial_effect), places them on a node (v3.nodes) and runs the
update rule and the large-trial override.
"""
from __future__ import annotations

import math
from typing import Optional

from v3 import rob2, rules
from v3 import reviews as RV

ARM_NUMBERS = ("mean", "sd", "se", "events")
# V3TF v3.1: the population fields sit at the top level of the answer (the review schema's
# population object, flattened; a nested top-level object broke Opus's tool call).
POPULATION_FIELDS = ("sex", "training", "age_min", "age_max", "age_mean", "age_quote",
                     "nutrient_status", "health", "condition")
# Explicit designs the update re-pool does not take: a crossover's arms are the same
# people (a parallel-arm variance would count them twice), a cluster trial needs its
# design effect, a non-randomised study is not a trial. Unstated stays usable
# (CLAUDE.md invariant 7: unknown defaults to KEEP; the trial was screened in as an RCT).
UNUSABLE_DESIGNS = ("crossover", "cluster", "non_randomised")


def _arm_key(arm: dict) -> tuple:
    return tuple((arm or {}).get(k) for k in ARM_NUMBERS + ("n",))


def verify_result(res: dict, text: str) -> list[str]:
    """Why a copied result fails its quote ([] = verified). Every copied number except n
    must be in `quote`; n in `quote` or in `n_quote`; both quotes in the text."""
    why = []
    q = res.get("quote") or ""
    if not q or not RV.quote_in(q, text):
        return ["quote not found in the trial text"]
    nq = res.get("n_quote")
    if nq and not RV.quote_in(nq, text):
        nq = None
        why.append("n_quote not found in the trial text")
    for side in ("supplement", "control"):
        arm = res.get(side) or {}
        for k in ARM_NUMBERS:
            if arm.get(k) is not None and not RV._number_in(arm[k], q):
                why.append(f"{side} {k} {arm[k]} not in the quote")
        n = arm.get("n")
        if n is not None and not (RV._number_in(n, q) or (nq and RV._number_in(n, nq))):
            why.append(f"{side} n {n} not in the quote or n_quote")
    return why


def _sd(arm: dict) -> Optional[float]:
    """The SD as printed; else from a printed SE: SD = SE x sqrt(n) (Cochrane Handbook 6.5.2.2)."""
    if arm.get("sd") is not None:
        return arm["sd"]
    if arm.get("se") is not None and arm.get("n"):
        return arm["se"] * math.sqrt(arm["n"])
    return None


def _usable_arm(arm: dict) -> dict:
    return {"mean": arm.get("mean"), "sd": _sd(arm), "n": arm.get("n"), "events": arm.get("events"),
            "sd_from_se": arm.get("sd") is None and _sd(arm) is not None}


def agreed_results(first: list, second: list, text: str, ingredient_outcomes=None) -> tuple[list, list]:
    """Results both readers copied with the same numbers (and verified against their
    quotes), then ONE per outcome: mids.json measure_order, then the trial's primary
    outcome, then the first reader's order. Returns (kept, notes)."""
    notes, ver = [], {}
    for side, rows in (("first", first), ("second", second)):
        ok = []
        for r in rows or []:
            why = verify_result(r, text)
            if why:
                notes.append(f"{side} {r.get('outcome_id')} {r.get('measure')!r}: {'; '.join(why)}")
            else:
                ok.append(r)
        ver[side] = ok

    def key(r):
        return (r.get("outcome_id"), r.get("value_type"),
                _arm_key(r.get("supplement")), _arm_key(r.get("control")))
    second_keys = {}
    for r in ver["second"]:
        second_keys.setdefault(key(r), []).append(r)
    both = []
    for i, r in enumerate(ver["first"]):
        if second_keys.get(key(r)):
            twin = second_keys[key(r)].pop(0)
            both.append((i, r, twin))
        else:
            notes.append(f"{r.get('outcome_id')} {r.get('measure')!r}: second reader did not copy the same numbers")
    by_outcome = {}
    for i, r, twin in both:
        if ingredient_outcomes is not None and r.get("outcome_id") not in ingredient_outcomes:
            continue
        order = RV._measure_order(r["outcome_id"]) if r.get("outcome_id") else []
        rank = (RV._measure_rank(r, order), 0 if (r.get("primary") and twin.get("primary")) else 1, i)
        cur = by_outcome.get(r.get("outcome_id"))
        if cur is None or rank < cur[0]:
            by_outcome[r.get("outcome_id")] = (rank, r)
    return [r for _, r in by_outcome.values()], notes


def _answers(reading: Optional[dict], outcome_id: str, text: str) -> tuple[dict, list]:
    """One reader's answers for one outcome (domains 1-2 from `trial`, 3-5 from that
    outcome). A Y or N whose quote is missing or not in the text is dropped (None)."""
    out, notes = {}, []
    if not reading:
        return out, notes
    items = list(reading.get("trial") or [])
    for o in reading.get("outcomes") or []:
        if o.get("outcome_id") == outcome_id:
            items += o.get("answers") or []
    for a in items:
        q, ans, quote = a.get("q"), a.get("answer"), a.get("quote")
        if q is None or q in out:
            continue
        if ans in ("Y", "N") and not (quote and all(RV.quote_in(x, text) for x in RV._quote_parts(quote))):
            notes.append(f"RoB 2 {q} answer {ans} dropped: quote missing or not in the text")
            ans = None
        if ans == "NI" and q in rob2.NO_NI:
            ans = None
        out[q] = ans
    return out, notes


def rob(first: Optional[dict], second: Optional[dict], outcome_id: str, text: str) -> dict:
    """RoB 2 for one result from two readers: each reader's answers through the default
    trees; a domain is kept only when both readers' answers give the same judgement
    (else unknown); overall = rules.json rob2.overall over the reconciled domains."""
    a1, n1 = _answers(first, outcome_id, text)
    a2, n2 = _answers(second, outcome_id, text)
    if not a1 or not a2:
        return {"domains": {}, "overall": None, "disputed": [], "notes": n1 + n2 + ["RoB 2 not read"]}
    d1, d2 = rob2.assess(a1)["domains"], rob2.assess(a2)["domains"]
    domains, disputed = {}, []
    for n in rob2.QUESTIONS:
        if d1[n] is not None and d1[n] == d2[n]:
            domains[n] = d1[n]
        else:
            domains[n] = None
            if d1[n] is not None and d2[n] is not None:
                disputed.append(n)
    return {"domains": domains, "overall": rob2.overall(domains), "disputed": disputed, "notes": n1 + n2}


def _agree(a, b):
    return a if a is not None and a == b else None


def trial_records(record: dict, facts_first: dict, facts_second: dict, text: str, tier: str,
                  rob_first: Optional[dict] = None, rob_second: Optional[dict] = None,
                  outcomes=None) -> tuple[list, dict]:
    """One reconciled record per outcome for v3.reviews.grade_node(new_trials=...), and
    a log. `record`: the Europe PMC record (id, published, first_author, year)."""
    pop1, pop2 = [RV.check_age({"population": {k: f.get(k) for k in POPULATION_FIELDS}}, text)
                  for f in (facts_first, facts_second)]
    population = RV.merge_population(pop1[0]["population"], pop2[0]["population"])
    design = _agree(facts_first.get("design"), facts_second.get("design"))
    alone = _agree(facts_first.get("ingredient_alone"), facts_second.get("ingredient_alone"))
    # Either reader saying the control arm takes the ingredient too is enough to refuse it
    # (CLAUDE.md invariant 7: no real contrast); never pooled on one reader's 'false'.
    both_arms = True if True in (facts_first.get("control_gets_ingredient"),
                                 facts_second.get("control_gets_ingredient")) else None
    registry = _agree(facts_first.get("registry_id"), facts_second.get("registry_id")) or record.get("registration_id")
    kept, notes = agreed_results(facts_first.get("results"), facts_second.get("results"), text, outcomes)
    notes += pop1[1] + pop2[1]
    author = (record.get("first_author") or "").split()
    base = {"id": record["id"], "published": record.get("published"), "registry_id": registry,
            "author_year": f"{author[0].lower()} {record['year']}" if author and record.get("year") else None,
            "design": design, "ingredient_alone": alone, "control_gets_ingredient": both_arms,
            "population": population, "text_tier": tier}
    out = []
    for r in kept:
        rb = (rob(rob_first, rob_second, r["outcome_id"], text) if tier == "full_text"
              else {"domains": {}, "overall": None, "disputed": [], "notes": ["abstract only: RoB 2 not assessed"]})
        notes += rb["notes"]
        out.append({**base, "outcome_id": r["outcome_id"], "measure": r.get("measure"),
                    "value_type": r.get("value_type"), "unit": r.get("unit"),
                    "supplement": _usable_arm(r.get("supplement") or {}),
                    "control": _usable_arm(r.get("control") or {}),
                    # rules.json rob2.v3_reads_in_grades: v3's own RoB 2 is recorded (rob_v3)
                    # and enters grades only once the readers pass the gold set
                    "rob_overall": rb["overall"] if rules.rule("rob2.v3_reads_in_grades") else None,
                    "rob_v3": rb["overall"], "rob_domains": rb["domains"],
                    "rob_disputed": rb["disputed"]})
    return out, {"id": record["id"], "results_kept": len(out), "design": design,
                 "ingredient_alone": alone, "notes": notes}


def unusable(rec: dict) -> Optional[str]:
    """Why a reconciled record cannot join a re-pool (before its effect is computed)."""
    if rec.get("design") in UNUSABLE_DESIGNS:
        return f"{rec['design']} design (not re-pooled with parallel trials)"
    if rec.get("ingredient_alone") is False:
        return "the supplement arm also gets another active ingredient"
    if rec.get("control_gets_ingredient"):
        return "the control arm also takes the ingredient (a dose comparison, no real control)"
    return None
