"""
RoB 2 in code (docs/V3.md §4 step 6; vocab/v3/rules.json rob2.algorithm, rob2.overall).

The readers answer the signalling questions with quotes; this module maps the
answers to domain judgements with the DEFAULT decision trees of the RoB 2
guidance for parallel-group trials, effect of assignment to intervention
(22 August 2019 version, riskofbias.info; read 2026-11-19):

    domain 1  randomization process            Table 4 (gap filled from Table 3)
    domain 2  deviations from intended          Table 6 (parts 1 and 2)
              interventions (assignment)
    domain 3  missing outcome data              Table 10
    domain 4  measurement of the outcome        Table 12
    domain 5  selection of the reported result  Table 14

"This is only a suggested decision tree: all default judgements can be
overridden by assessors." v3 has no assessor, so it never overrides a default.

Answers: Y, PY, PN, N, NI ('No information'); None = not answered, or the two
readers disagree (CLAUDE.md invariant 9). A question the tree needs that is None
leaves the domain unknown (None), never Low; a domain decided before that
question is reached keeps its judgement.
"""
from __future__ import annotations

from typing import Mapping, Optional

from v3 import rules

LOW, SOME, HIGH = "low", "some_concerns", "high"
ANSWERS = ("Y", "PY", "PN", "N", "NI")
QUESTIONS = {1: ("1.1", "1.2", "1.3"),
             2: ("2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7"),
             3: ("3.1", "3.2", "3.3", "3.4"),
             4: ("4.1", "4.2", "4.3", "4.4", "4.5"),
             5: ("5.1", "5.2", "5.3")}
# 3.2's response options are NA/Y/PY/PN/N (Box 8): 'No information' is not an answer.
NO_NI = {"3.2"}


class _Missing(Exception):
    """A question the tree needs is unanswered."""


def _get(a: Mapping, q: str) -> str:
    v = a.get(q)
    if v is None:
        raise _Missing(q)
    if v not in ANSWERS or (v == "NI" and q in NO_NI):
        raise ValueError(f"RoB 2 question {q}: invalid answer {v!r}")
    return v


def _yes(v: str) -> bool:
    return v in ("Y", "PY")


def _no(v: str) -> bool:
    return v in ("N", "PN")


def _safe(fn, a: Mapping) -> Optional[str]:
    try:
        return fn(a)
    except _Missing:
        return None


def _d1(a: Mapping) -> str:
    """Table 4. 1.1 sequence random? 1.2 allocation concealed? 1.3 imbalance suggests a problem?"""
    conc = _get(a, "1.2")
    if _no(conc):
        return HIGH                                   # any, N/PN, any
    imb = _get(a, "1.3")
    if conc == "NI":
        return HIGH if _yes(imb) else SOME            # any, NI, Y/PY | N/PN/NI
    if _yes(imb):
        return SOME                                   # Y/PY or N/PN/NI, Y/PY, Y/PY
    # Y/PY/NI, Y/PY, NI/N/PN -> Low. Sequence N/PN, concealed, no imbalance problem is
    # absent from Table 4; Table 3 'Some concerns' (i.1) concealed AND (i.2.1) not random.
    return SOME if _no(_get(a, "1.1")) else LOW


def _d2_part1(a: Mapping) -> str:
    """Table 6, part 1 (2.1-2.5)."""
    v21, v22 = a.get("2.1"), a.get("2.2")
    known = [_get(a, q) for q, v in (("2.1", v21), ("2.2", v22)) if v is not None]
    if not any(_yes(v) or v == "NI" for v in known):
        _get(a, "2.1"), _get(a, "2.2")                # both needed for 'Both N/PN'
        return LOW
    dev = _get(a, "2.3")
    if _no(dev):
        return LOW
    if dev == "NI":
        return SOME
    aff = _get(a, "2.4")
    if _no(aff):
        return SOME
    return SOME if _yes(_get(a, "2.5")) else HIGH     # 2.5 N/PN/NI -> High


def _d2_part2(a: Mapping) -> str:
    """Table 6, part 2 (2.6, 2.7)."""
    if _yes(_get(a, "2.6")):
        return LOW
    return SOME if _no(_get(a, "2.7")) else HIGH      # 2.7 Y/PY/NI -> High


def _worst(parts: list) -> Optional[str]:
    """High if any known part is High; else unknown if any part is unknown; else the worst."""
    if HIGH in parts:
        return HIGH
    if None in parts:
        return None
    return SOME if SOME in parts else LOW


def _d2(a: Mapping) -> Optional[str]:
    return _worst([_safe(_d2_part1, a), _safe(_d2_part2, a)])


def _d3(a: Mapping) -> str:
    """Table 10. 3.1 complete data? 3.2 evidence of no bias? 3.3 could depend on true value? 3.4 likely?"""
    if _yes(_get(a, "3.1")):
        return LOW
    if _yes(_get(a, "3.2")):
        return LOW
    if _no(_get(a, "3.3")):
        return LOW
    return SOME if _no(_get(a, "3.4")) else HIGH      # 3.4 Y/PY/NI -> High


def _d4(a: Mapping) -> str:
    """Table 12. 4.1 inappropriate? 4.2 differed between groups? 4.3 assessors aware?
    4.4 could be influenced? 4.5 likely influenced?"""
    v41, v42 = a.get("4.1"), a.get("4.2")
    for q, v in (("4.1", v41), ("4.2", v42)):
        if v is not None and _yes(_get(a, q)):
            return HIGH                               # Y/PY to 4.1 or 4.2: any response elsewhere
    _get(a, "4.1")
    differed = _get(a, "4.2")
    floor = SOME if differed == "NI" else LOW         # the 4.2 = NI rows end Some concerns, not Low
    if _no(_get(a, "4.3")):
        return floor
    if _no(_get(a, "4.4")):
        return floor
    return SOME if _no(_get(a, "4.5")) else HIGH      # 4.5 Y/PY/NI -> High


def _d5(a: Mapping) -> str:
    """Table 14. 5.1 analysed in accordance with a pre-specified plan? 5.2 selected from
    multiple outcome measurements? 5.3 selected from multiple analyses?"""
    for q in ("5.2", "5.3"):
        if a.get(q) is not None and _yes(_get(a, q)):
            return HIGH                               # either 5.2 or 5.3 Y/PY
    v52, v53 = _get(a, "5.2"), _get(a, "5.3")
    if "NI" in (v52, v53):
        return SOME
    return LOW if _yes(_get(a, "5.1")) else SOME      # 5.1 N/PN/NI -> Some concerns


DOMAINS = {1: _d1, 2: _d2, 3: _d3, 4: _d4, 5: _d5}


def domain(n: int, answers: Mapping) -> Optional[str]:
    """One domain's default judgement, or None when a needed answer is missing."""
    return _safe(DOMAINS[n], answers)


def overall(domains: Mapping[int, Optional[str]], vocab_dir=None) -> Optional[str]:
    """rob2.overall: the worst domain (Table 1, without its 'some concerns in multiple
    domains' judgement). Unknown when a domain is unknown and none is High."""
    if rules.rule("rob2.overall", vocab_dir) != "worst_domain":
        raise ValueError("rob2.overall changed; update v3.rob2.overall")
    return _worst([domains.get(n) for n in DOMAINS])


def assess(answers: Mapping, vocab_dir=None) -> dict:
    """Signalling answers (question id -> Y/PY/PN/N/NI/None) -> the five domains, the
    overall judgement and the count of Some-concerns domains (shown as a flag)."""
    if rules.rule("rob2.algorithm", vocab_dir) != "rob2_2019_default_trees":
        raise ValueError("rob2.algorithm changed; update v3.rob2")
    d = {n: domain(n, answers) for n in DOMAINS}
    return {"domains": d, "overall": overall(d, vocab_dir),
            "some_concerns_domains": sum(1 for v in d.values() if v == SOME)}
