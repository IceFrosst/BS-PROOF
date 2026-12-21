"""
Review layer, deterministic part (docs/V3.md §4 step 4, §11). NO MODEL.

Takes what the review agents copied (V3F / V3FR results, V3A AMSTAR answers)
and decides, in code:
  verify      every result's quote is in the review text and holds its numbers
  reconcile   a result is kept only when both readers printed the same numbers
              and agree on what it is (CLAUDE.md invariant 9: never merged)
  amstar      critical flaws counted from the seven answers
  grades      per (outcome, node): the result each review offers the node, the
              index review (v3.selection), and the letter (v3.grade)
Every refusal is kept with its reason.
"""
from __future__ import annotations

import calendar
import math
import re
from dataclasses import asdict, dataclass, field
from datetime import date
from typing import Optional

from v3 import grade as grading
from v3 import nodes, rules, selection, trials
from v3.certainty import Evidence

# --------------------------------------------------------------------------- text

_DASHES = dict.fromkeys(map(ord, "−–—‐‑"), "-")


def norm(text: str) -> str:
    """Whitespace, minus signs and the middle-dot decimal (Lancet) normalised."""
    t = (text or "").translate(_DASHES).replace("·", ".").replace(" ", " ")
    return re.sub(r"\s+", " ", t).strip().lower()


def squash(text: str) -> str:
    """norm() without whitespace or table-cell separators: the same characters in the
    same order. Table text arrives with cells run together ('male370.55[0.32, 0.79]')
    while a reader quotes the row cell by cell ('Male|37|0.55|[0.32, 0.79]'):
    measured 2026-11-10, 26 of 50 refused creatine quotes. The numbers are still
    checked inside the quote (_number_in), so nothing is accepted that is not printed."""
    return re.sub(r"[\s|]+", "", norm(text))


def quote_in(quote: str, text: str) -> bool:
    return norm(quote) in norm(text) or squash(quote) in squash(text)


def _number_in(value: float, quote: str) -> bool:
    """The number as printed, sign included: '0.68', '−5.97', '− 5.97', '1·04', '.94'. A
    hyphen between two digits is a range ('0.26-1.11'), never a minus sign. A minus sign
    set apart from its number by a space ('− 17.36 min (95% CI: − 27.27 to − 7.44)', BMC
    typesetting) is still its sign: magnesium run 20261212_020216 refused that sleep
    result as +17.36. Only the true minus (U+2212) is joined so: a spaced en dash or
    hyphen after a word ('lean mass – 0.68 kg') is punctuation."""
    q = re.sub(r"\u2212\s+(?=\.?\d)", "\u2212", quote or "")
    q = re.sub(r"(\d)\s*-\s*(?=\d)", r"\1 to ", norm(q))
    for tok in re.findall(r"-?\d*\.?\d+", q):
        try:
            if abs(float(tok) - value) < 1e-9:
                return True
        except ValueError:
            pass
    return False


NUMBER_FIELDS = ("estimate", "ci_low", "ci_high")


def verify(result: dict, text: str) -> list[str]:
    """Reasons to refuse a result; empty means its quote and numbers check out."""
    out = []
    quote = result.get("quote")
    if not quote:
        return ["no quote"]
    if not quote_in(quote, text):
        out.append("quote not found in the review text")
    for f in NUMBER_FIELDS:
        v = result.get(f)
        if v is None:
            out.append(f"{f} missing")
        elif not _number_in(v, quote):
            out.append(f"{f} {v} not in the quote")
    return out


# --------------------------------------------------------------------- reconcile

IDENTITY = ("outcome_id", "effect_type", "is_subgroup")
# rules.json reconcile.counts: a conflict makes the count unknown (the grade is incomplete).
COUNTS = ("k", "n", "i2_percent", "control_events", "control_total", "egger_p")
# A conflict on what the result IS refuses it (CLAUDE.md invariant 9).
AGREE = ("convention", "grade", "interaction_p", "prespecified", "subgroup_split", "ingredient_alone")

_COUNT_WORDS = {"n": r"participants|patients|subjects|individuals|people|adults|women|men",
                "k": r"trials|studies|rcts",
                "i2_percent": r"i2|i²|i 2"}


_WORDS = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
          "fifteen sixteen seventeen eighteen nineteen twenty").split()


def _integer_in(value, quote: str) -> bool:
    """The count as printed: digits (with thousands separators) or a word up to twenty
    ('In the four trials with resistance training')."""
    q = norm(quote)
    if float(value).is_integer() and 0 <= value < len(_WORDS) and re.search(rf"\b{_WORDS[int(value)]}\b", q):
        return True
    for _ in range(3):  # '92 045', '92,045', thin spaces
        q = re.sub(r"(\d)[ ,\u2009\u202f](\d{3})(?!\d)", r"\1\2", q)
    return any(abs(float(t) - float(value)) < 1e-9 for t in re.findall(r"\d+(?:\.\d+)?", q))


def check_counts(result: dict) -> tuple[dict, list[str]]:
    """Drop a count that contradicts the reader's own quote when the quote names it."""
    r, notes = dict(result), []
    q = norm(result.get("quote") or "")
    for f, words in _COUNT_WORDS.items():
        v = r.get(f)
        if v is not None and re.search(words, q) and not _integer_in(v, q):
            r[f] = None
            notes.append(f"{f} {v} not in the reader's own quote")
    return r, notes


def check_age(result: dict, text: str) -> tuple[dict, list[str]]:
    """The age range (or mean) must be printed: age_quote in the text and each number in the quote.
    A quote not in the text wipes every bound; a number not in the quote wipes that bound
    only (the others are verified). Ages are in years: a quote that prints months verifies
    the years it equals ('3 months to 18 years' -> 0.25, 18). A wiped age is treated as not
    stated (nodes.json unknown_axis), with a note; the result itself is kept (its estimate
    is verified separately). Vitamin C run 20261212_150640: age_min 0.25 ('3 months') failed,
    both bounds were wiped, and a review of children was taken to include adults."""
    pop = dict(result.get("population") or {})
    notes = []
    if pop.get("age_mean") is not None and (pop.get("age_min") is not None or pop.get("age_max") is not None):
        # A printed range wins over a mean (prompt: "a range printed -> age_mean null").
        # Measured 2026-11-17 (V3F/V3FR v3.3 cache): readers filled both on 9 reviews;
        # a mean missing from the quote then wiped a valid range (creatine,
        # doi:10.3389/fnut.2026.1919884, ">=60 years" lost, older adults read as any age).
        pop["age_mean"] = None
        result = {**result, "population": pop}
        notes.append("age_mean dropped: a range is printed")
    bounds = [b for b in ("age_min", "age_max", "age_mean") if pop.get(b) is not None]
    if not bounds:
        return result, notes
    q = pop.get("age_quote")
    bad = bounds
    if not q:
        why = "age range without a quote"
    elif not all(quote_in(part, text) for part in _quote_parts(q)):
        why = "age quote not found in the review text"
    else:
        bad = [b for b in bounds if not _age_in(pop[b], q)]
        why = "age " + ", ".join(f"{b} {pop[b]}" for b in bad) + " not in the age quote"
    if not bad:
        return result, notes
    for b in bad:
        pop[b] = None
    return {**result, "population": pop}, notes + [why + "; " + (
        "age treated as not stated" if len(bad) == len(bounds) else "that bound treated as not stated")]


_AGE_MONTHS = re.compile(r"(\d+(?:\.\d+)?)(?:\s*(?:-|\u2013|to)\s*(\d+(?:\.\d+)?))?\s*months?\b")


def _age_in(years: float, quote: str) -> bool:
    """The age as printed: in years, or in months where the quote prints months. A number
    printed as months ('3 months', '6-24 months') never verifies the same number of years."""
    q = norm(quote)
    months = [float(x) for m in _AGE_MONTHS.finditer(q) for x in m.groups() if x]
    if any(abs(m / 12 - years) < 1e-6 for m in months):
        return True
    return _number_in(years, _AGE_MONTHS.sub(" ", q))


def _quote_parts(q: str) -> list[str]:
    """An age quote joining two printed passages with an ellipsis ('aged >=60 years ...
    pooled mean age 67.4'): each passage must be in the text verbatim; the numbers are
    still checked inside the quote."""
    return [p for p in re.split(r"\s*(?:\.\.\.|…)\s*", q) if p.strip()] or [q]


def check_design(result: dict, text: str) -> tuple[dict, list[str]]:
    """The study designs a result pools must be stated: designs_quote in the text.
    Otherwise designs is treated as not stated (the grade is then incomplete)."""
    if result.get("designs") is None:
        return result, []
    q = result.get("designs_quote")
    if q and quote_in(q, text):
        return result, []
    why = "designs without a quote" if not q else "designs quote not found in the review text"
    return {**result, "designs": None}, [why + "; designs treated as not stated"]


def _blank(v):
    """'not_applicable' and null say the same thing about a population axis."""
    return None if v in (None, "not_applicable") else v


def _key(r: dict):
    return (r.get("outcome_id"), r.get("effect_type"),
            r.get("estimate"), r.get("ci_low"), r.get("ci_high"))


def merge_population(p1: dict, p2: dict) -> dict:
    """Two readers' population dicts -> one. Founder 2026-11-10: a population trait the
    readers disagree on is unknown (not 'mixed', which would count as direct): listed in
    "disputed", and the grade of a node that specifies it is incomplete. A trait only one
    reader fills becomes null (not stated)."""
    merged, disputed = dict(p1), []
    for a in nodes.AXES + ("condition", "age_min", "age_max", "age_mean"):
        x, y = _blank(p1.get(a)), _blank(p2.get(a))
        if a == "condition" and x != y:
            merged[a] = None      # free-text wording ('critically ill' vs 'critical illness')
            if x is not None and y is not None:
                merged["conditions"] = [x, y]   # both kept: v3.nodes.same_condition needs both
            continue
        if x is not None and y is not None and x != y:
            merged[a] = None
            ax = "age" if a.startswith("age_") else a
            if ax not in disputed:
                disputed.append(ax)
        elif x is None or y is None:
            merged[a] = None
    if disputed:
        merged["disputed"] = disputed
    return merged


def reconcile(first: list[dict], second: list[dict]) -> tuple[list[dict], list[tuple[dict, str]]]:
    """Keep a result only when both readers printed the same numbers. A field both
    readers fill with DIFFERENT values refuses the result (no averaging, no 'pick one').
    A field only one reader fills becomes null: a single reading never enters a grade,
    and the unknown makes the grade incomplete (founder 2026-11-09). Measured on the
    first creatine demo: 5 of 5 identical results were refused because one reader left
    nutrient_status blank and the other wrote 'not_applicable'."""
    by_key = {}
    for r in second:
        by_key.setdefault(_key(r), []).append(r)
    kept, refused = [], []
    for r in first:
        twins = by_key.get(_key(r), [])
        if not twins:
            refused.append((r, "second reader did not report these numbers"))
            continue
        other = twins.pop(0)
        merged = dict(r)
        merged["population"] = dict(r.get("population") or {})
        conflicts = []
        for f in COUNTS:
            x, y = r.get(f), other.get(f)
            if x is None or y is None or x != y:
                merged[f] = None if (x is None or y is None or x != y) else x
        for f in AGREE:
            x, y = r.get(f), other.get(f)
            if x is not None and y is not None and x != y:
                conflicts.append(f)
            elif x is None or y is None:
                merged[f] = None
        merged["population"] = merge_population(r.get("population") or {}, other.get("population") or {})
        # Study designs (2026-11-13): agreeing readers keep it; one reader alone or two
        # different answers leave it unknown (start not assessed, grade incomplete).
        if r.get("designs") is None or r.get("designs") != other.get("designs"):
            merged["designs"] = None
            merged["designs_disputed"] = (r.get("designs") is not None and other.get("designs") is not None)
        if conflicts:
            refused.append((r, "readers disagree on " + ", ".join(conflicts)))
            continue
        kept.append(merged)
    return kept, refused


# ------------------------------------------------------------------------ AMSTAR

CRITICAL = ("protocol_registered", "comprehensive_search", "excluded_studies_justified", "rob_assessed",
            "meta_analysis_methods_appropriate", "rob_considered_in_interpretation",
            "publication_bias_assessed")


# ------------------------------------------------- the review's per-trial rows (M4 stage 2)

ROW_CORE = ("effect", "ci_low", "ci_high", "mean_supplement", "sd_supplement", "mean_control", "sd_control")
ROW_SIDE = ("n_supplement", "n_control", "weight_percent", "year")


def _trial_key(row: dict) -> tuple:
    words = re.findall(r"[a-z]+", norm(row.get("trial") or ""))
    return (words[0] if words else "", row.get("year"))


def verify_trial_row(row: dict, text: str) -> tuple[Optional[dict], list[str]]:
    """A per-trial row is kept only when its quote is in the text and holds every core number
    (the effect and CI, or the arm means and SDs). A side number (n, weight, year) not in the
    quote becomes null; a RoB judgement whose quote is not in the text, or does not name the
    trial, becomes null. Returns (row or None, notes)."""
    q = row.get("row_quote") or ""
    if not q or not quote_in(q, text):
        return None, ["row quote not in the text"]
    bad = [f for f in ROW_CORE if row.get(f) is not None and not _number_in(row[f], q)]
    if bad:
        return None, [f"{', '.join(bad)} not in the row quote"]
    row, notes = dict(row), []
    for f in ROW_SIDE:
        if row.get(f) is not None and not _number_in(row[f], q):
            notes.append(f"{f} {row[f]} not in the row quote: unknown")
            row[f] = None
    if row.get("rob_overall") is not None:
        rq = row.get("rob_quote") or ""
        name = _trial_key(row)[0]
        if not (rq and quote_in(rq, text) and name and name in norm(rq)):
            notes.append("risk-of-bias quote not in the text or not naming the trial: unknown")
            row["rob_overall"] = None
    return row, notes


def reconcile_trial_rows(first: list[dict], second: list[dict]) -> tuple[list[dict], list[str]]:
    """Rows of one pooled result from two readers (CLAUDE.md invariant 9). A row is kept only
    when both readers copied it with the same core numbers; a side value or RoB judgement
    they disagree on becomes unknown. A row only one reader copied is dropped, so the table
    then fails v3.trials.check_table's trial count and is not used."""
    def index(rows):
        out = {}
        for r in rows:
            out.setdefault(_trial_key(r), []).append(r)
        return out
    a, b = index(first), index(second)
    kept, notes = [], []
    for key in sorted(set(a) | set(b), key=str):
        ra, rb = a.get(key, []), b.get(key, [])
        if len(ra) != 1 or len(rb) != 1:
            notes.append(f"{key}: copied by {len(ra)} and {len(rb)} reader rows: dropped")
            continue
        x, y = ra[0], rb[0]
        if any(x.get(f) != y.get(f) for f in ROW_CORE):
            notes.append(f"{key}: the readers copied different numbers: dropped")
            continue
        row = dict(x)
        for f in ROW_SIDE + ("registry_id", "rob_overall"):
            if x.get(f) != y.get(f):
                row[f] = None
                notes.append(f"{key}: {f} differs between readers: unknown")
        kept.append(row)
    return kept, notes


GRADE_ROB_WORDS = ("serious", "bias", "downgrad")


def reconcile_grade_rob(result: dict, first: Optional[dict], second: Optional[dict],
                        text: str) -> tuple[Optional[dict], list[str]]:
    """The review's own GRADE risk-of-bias judgement for one result (V3P + V3PR), kept only
    when both readers give the same rating and each quote is in the text and speaks of it."""
    notes, ratings = [], []
    for side, e in (("first", first), ("second", second)):
        rating, q = (e or {}).get("grade_rob"), (e or {}).get("grade_rob_quote")
        if rating is None:
            return None, notes
        if not (q and quote_in(q, text) and any(w in norm(q) for w in GRADE_ROB_WORDS)):
            return None, notes + [f"{side} GRADE risk-of-bias quote not in the text or not about it"]
        ratings.append((rating, q))
    if ratings[0][0] != ratings[1][0]:
        return None, notes + [f"GRADE risk of bias read as {ratings[0][0]} and {ratings[1][0]}: unknown"]
    return {"outcome_id": result.get("outcome_id"), "effect_type": result.get("effect_type"),
            "estimate": result.get("estimate"), "rating": ratings[0][0], "quote": ratings[0][1]}, notes


def reconcile_value_type(result: dict, first: Optional[dict], second: Optional[dict],
                         text: str) -> Optional[dict]:
    """Whether the index review pooled final values or change scores for this result (V3P
    v3.2): kept only when both readers say the same and each quote is in the text."""
    got = []
    for e in (first, second):
        vt, q = (e or {}).get("value_type"), (e or {}).get("value_type_quote")
        if vt not in ("final", "change") or not (q and quote_in(q, text)):
            return None
        got.append((vt, q))
    if got[0][0] != got[1][0]:
        return None
    return {"outcome_id": result.get("outcome_id"), "effect_type": result.get("effect_type"),
            "estimate": result.get("estimate"), "value_type": got[0][0], "quote": got[0][1]}


def amstar_flaws(items: Optional[dict]) -> Optional[int]:
    """Critical flaws = critical domains answered 'no'. None when any is not assessed."""
    gate = rules.rule("review.quality_gate")
    if set(gate["critical_items"]) != set(CRITICAL):
        raise ValueError("review.quality_gate critical items changed; update v3.reviews.CRITICAL")
    if not items:
        return None
    answers = [(items.get(k) or {}).get("answer") for k in CRITICAL]
    if any(a is None for a in answers):
        return None
    return sum(a == "no" for a in answers)


# ---------------------------------------------------------------- search date

_MONTHS = {m.lower(): i for i, m in enumerate(calendar.month_name) if m}
_MONTHS.update({m.lower(): i for i, m in enumerate(calendar.month_abbr) if m})


def _day(y: int, mo: int, d: Optional[int]) -> date:
    """That day; for no day, or a day the month does not have ('September 31, 2024',
    printed so in doi:10.3389/fnut.2025.1524830), the month's last day, as for a month
    named alone: the day is never moved to a neighbouring one, and never crashes."""
    last = calendar.monthrange(y, mo)[1]
    return date(y, mo, d if d and 1 <= d <= last else last)


def search_date(text: Optional[str]) -> Optional[str]:
    """The END of the search: the LATEST date the words name ('between May 1, 2020 and
    April 30, 2024' -> 2024-04-30), and for a month or year alone its last day ('until
    May 2022' -> 2022-05-31; '2021' -> 2021-12-31). A day the month does not have counts
    as the month alone. None if no date is named."""
    if not text:
        return None
    t = norm(text)
    months = "|".join(sorted(_MONTHS, key=len, reverse=True))
    found, spans = [], []
    for m in re.finditer(r"\b(\d{4})-(\d{2})(?:-(\d{2}))?\b", t):      # ISO, as a reader may write it
        y, mo = int(m.group(1)), int(m.group(2))
        if 1 <= mo <= 12:
            found.append(_day(y, mo, int(m.group(3)) if m.group(3) else None)); spans.append(m.span())
    for m in re.finditer(rf"(\d{{1,2}})(?:st|nd|rd|th)? ({months})\.? (\d{{4}})", t):
        found.append(_day(int(m.group(3)), _MONTHS[m.group(2)], int(m.group(1)))); spans.append(m.span())
    for m in re.finditer(rf"({months})\.? (\d{{1,2}}),? (\d{{4}})", t):
        found.append(_day(int(m.group(3)), _MONTHS[m.group(1)], int(m.group(2)))); spans.append(m.span())
    for m in re.finditer(rf"({months})\.? (\d{{4}})", t):
        if any(a <= m.start() < b for a, b in spans):
            continue
        y, mo = int(m.group(2)), _MONTHS[m.group(1)]
        found.append(date(y, mo, calendar.monthrange(y, mo)[1])); spans.append(m.span())
    for m in re.finditer(r"\b(19\d{2}|20\d{2})\b", t):
        if not any(a <= m.start() < b for a, b in spans):
            found.append(date(int(m.group(1)), 12, 31))
    return max(found).isoformat() if found else None


# ------------------------------------------------------------------------ grades

@dataclass
class ReviewFacts:
    id: str                         # DOI or PMID
    title: str
    text_tier: str                  # full_text | abstract_only
    search_date: Optional[str]      # ISO
    critical_flaws: Optional[int]
    results: list                   # reconciled, verified result dicts
    refused: list = field(default_factory=list)
    trial_rows: list = field(default_factory=list)   # the review's own per-trial rows (M4 stage 2)
    grade_rob: list = field(default_factory=list)    # its own GRADE RoB judgement per result:
                                                     # {outcome_id, effect_type, estimate, rating, quote}
    value_types: list = field(default_factory=list)  # final | change pooled, per result (V3P v3.2):
                                                     # {outcome_id, effect_type, estimate, value_type, quote}


@dataclass
class NodeGrade:
    outcome: str
    node: str
    record: Optional[dict]
    index: Optional[str]
    result: Optional[dict]
    concordance: list
    refused: list
    notes: list
    trials: Optional[dict] = None   # per-trial table check, RoB source, newer trials (M4)
    # What the record was computed from (V3 §13): the grade input (with its Evidence), the
    # flags added after grading and the status override, so v3.product can re-grade offline.
    inputs: Optional[dict] = None


def _subgroup_usable(r: dict) -> bool:
    """D1: a by-trial subset is direct evidence (k >= 2); a within-trial split needs a
    significant, pre-specified interaction."""
    if not r.get("is_subgroup"):
        return True
    if r.get("subgroup_split") == "by_trial":
        return nodes.direct_enough(r.get("k") or 0, has_index_review=False)
    p = r.get("interaction_p")
    return p is not None and p < 0.05 and r.get("prespecified") is True


def _form_rule(ingredient: str, forms: list[str]) -> str:
    fv = rules.item("forms", ingredient)
    ref = fv["reference_form"]
    if ref is None:
        return "own"          # e.g. magnesium: pooled by elemental dose (forms.json)
    if not forms:
        return "unknown"
    labels = {fid: set(fid.split("_")) for fid in fv["forms"]}
    worst = "reference"
    order = ["reference", "same_molecule", "rule_a", "rule_c", "unknown", "rule_b"]
    for text in forms:
        words = set(re.findall(r"[a-z0-9]+", norm(text)))
        # One form whose words all appear in the text, or whose words cover the text.
        hits = [fid for fid, lw in labels.items() if lw <= words or (words and words <= lw)]
        hit = fv["forms"][hits[0]]["rule"] if len(hits) == 1 else "unknown"
        if order.index(hit) > order.index(worst):
            worst = hit
    return worst


def _measure_order(outcome: str) -> list[str]:
    """mids.json measure_order for this outcome (D4), or [] (the review's own measure)."""
    from v3.vocab import UnsignedRule
    try:
        v = rules.item("mids", outcome)
    except (UnsignedRule, KeyError):
        return []
    return [norm(x) for x in (v.get("measure_order") or [])] if isinstance(v, dict) else []


def _measure_rank(r: dict, order: list[str]) -> int:
    if not order:
        return 0
    m = norm(r.get("measure") or r.get("outcome_text") or "")
    return next((i for i, x in enumerate(order) if x == m), len(order))


# A review of reviews pools other reviews' results (and counts their shared trials more than
# once): never an index review nor concordance (CLAUDE.md invariant 6). Found 2026-12-21: omega-3
# run 20261214_234426 graded systolic blood pressure from doi:10.3389/fnut.2022.985451, "an umbrella
# meta-analysis" of 10 meta-analyses (k = 4 and 3 counted meta-analyses). Matched on the title: 10
# of the 419 review titles in the local runs, all umbrella reviews or reviews of reviews.
UMBRELLA_TITLE = re.compile(
    r"\bumbrella\b|\boverview of (?:systematic )?reviews\b|\breview of (?:systematic )?reviews\b|"
    r"\bsystematic review of (?:systematic reviews|meta-analys[ie]s)\b|"
    r"\bmeta-analys[ie]s of (?:systematic reviews and )?meta-analys[ie]s\b", re.I)


def is_umbrella(title: Optional[str]) -> bool:
    return bool(UMBRELLA_TITLE.search(title or ""))


def _offer(review: ReviewFacts, outcome: str, node: dict) -> tuple[Optional[dict], Optional[str], str]:
    """The result this review offers the node: (result, node match, why not)."""
    best, best_rank, why = None, None, "no result for this outcome"
    if is_umbrella(review.title):
        if any(r.get("outcome_id") == outcome for r in review.results):
            return None, None, "umbrella review: pools other reviews' results (CLAUDE.md invariant 6)"
        return None, None, why
    rank = {"same": 0, "contains": 1, "unknown": 2, "disjoint": 3}
    order = _measure_order(outcome)
    for r in review.results:
        if r.get("outcome_id") != outcome:
            continue
        if r.get("ingredient_alone") is False:
            why = "combination product (CLAUDE.md invariant 7)"
            continue
        if not _subgroup_usable(r):
            why = "subgroup without a direct by-trial subset or a confirmed interaction (D1)"
            continue
        pop = {k: v for k, v in (r.get("population") or {}).items() if v}
        m = nodes.match(pop, node)
        if m not in rank:
            why = f"population {m} for this node"
            continue
        if m == "unknown":
            # nodes.json match_rules.disputed_axis (founder 2026-12-12): the readers disagree
            # on a trait this group is defined by, so the result says nothing certain about
            # the group: no grade from it. Trigger: magnesium run 20261212_020216 graded
            # 'low in magnesium' A from a magnesium chloride subgroup.
            why = "the readers disagree on a trait that defines this group"
            continue
        # rules.json measures.selection (D4): only a measure with a usable MID qualifies.
        _, not_gradable = _grade_input(outcome, r, Evidence())
        if not_gradable:
            why = not_gradable
            continue
        # Most direct population first (match level, then how many of the node's
        # specific traits the result's population states); then the outcome's measure
        # order; then the review's overall estimate before a subgroup that is no more
        # direct (a duration or dose subgroup is not evidence about a population).
        key = (rank[m], -nodes.traits_matched(pop, node), _measure_rank(r, order),
               1 if r.get("is_subgroup") else 0, -(r.get("k") or 0))
        if best is None or key < best_rank:
            best, best_rank = (r, m), key
    return (best[0], best[1], "") if best else (None, None, why)


def _grade_input(outcome: str, r: dict, ev: Evidence) -> tuple[Optional[grading.GradeInput], str]:
    o = rules.item("outcomes", outcome)
    et = r["effect_type"]
    if et in ("RR", "OR", "HR"):
        if o["kind"] != "binary":
            return None, f"{et} for a continuous outcome"
        cr = None
        if r.get("control_events") is not None and r.get("control_total"):
            cr = r["control_events"] / r["control_total"]
        return grading.GradeInput(outcome, "ratio", r["estimate"], (r["ci_low"], r["ci_high"]),
                                  ratio_type=et.lower(), control_risk=cr, event=o["event"], evidence=ev), ""
    if et not in ("MD", "SMD"):
        return None, f"effect type {et} is not graded"
    if r.get("convention") is None:
        return None, "direction convention not stated (which arm a positive value favours)"
    sign = 1 if r["convention"] == "supplement_minus_control" else -1
    est, lo, hi = sign * r["estimate"], sign * r["ci_low"], sign * r["ci_high"]
    lo, hi = min(lo, hi), max(lo, hi)
    if et == "SMD":
        d = 1 if o["direction"] == "higher_better" else -1
        a, b = d * lo, d * hi
        return grading.GradeInput(outcome, "smd", d * est, (min(a, b), max(a, b)), evidence=ev), ""
    from v3.vocab import UnsignedRule
    try:
        mid = rules.item("mids", outcome)
    except UnsignedRule:
        mid = None
    # A MID that is text, not a number (muscle_cramps: "binary_outcomes fallback for the
    # first measure; none for the others") is no natural-unit MID: refused, never divided.
    if not isinstance(mid, dict) or isinstance(mid.get("mid"), bool) \
            or not isinstance(mid.get("mid"), (int, float)):
        return None, "mean difference without a signed natural-unit MID (needs an SMD)"
    factor = to_mid_unit(r.get("unit"), mid)
    if factor is None:
        return None, f"unit {r.get('unit')!r} differs from the MID's {mid.get('unit')!r}"
    est, lo, hi = est * factor, lo * factor, hi * factor
    return grading.GradeInput(outcome, "natural", est, (lo, hi), evidence=ev), ""


def _unit_key(unit: Optional[str]) -> str:
    """'mmol/L', 'mmol l-1' and 'mmol/l' are one unit; 'mg dL-1' is 'mg/dL'."""
    return norm(unit or "").replace(" ", "").replace("dl-1", "/dl").replace("l-1", "/l")


def to_mid_unit(unit: Optional[str], mid: dict) -> Optional[float]:
    """The factor that turns a value printed in `unit` into the MID's unit: 1 for the
    same unit, 1 / divide_by for a unit the signed MID lists under `convert`
    (mids.json triglycerides: mg/dL divided by 88.57), None otherwise (refused)."""
    if not unit:
        return None
    if _unit_key(unit) == _unit_key(mid.get("unit")):
        return 1.0
    for u, c in (mid.get("convert") or {}).items():
        if _unit_key(u) == _unit_key(unit):
            return 1 / c["divide_by"]
    return None


def _no_grade(outcome: str, refused: list) -> dict:
    """'?' without an index review. When reviews did report this outcome but none
    could be graded (no MID for the unit, D1, AMSTAR gate, ...), say so: that is
    not the same as no evidence (CLAUDE.md invariant 8)."""
    rec = grading.grade(grading.GradeInput(outcome, "smd")).as_dict()
    if refused:
        rec["label"] = "not_gradable"
        rec["flags"] = [f"{len({r for r, _ in refused})} review(s) report this outcome; none gradable "
                        "(reasons in 'refused')"]
    return rec


def _newer_trials(outcome: str, node: dict, r: dict, rv: ReviewFacts, check, new_trials) -> tuple[list, list]:
    """Newer trials (rules.json trials.window) on this node and outcome, each reduced to the
    index result's raw scale; and (trial id, reason) for those not usable."""
    ids = trials.table_ids(trials.rows_for(r, rv.trial_rows))
    kept, skipped = [], []
    for t in new_trials:
        if t.get("outcome_id") != outcome:
            continue
        pop = {k: v for k, v in (t.get("population") or {}).items() if v}
        m = nodes.match(pop, node)
        if m in ("disjoint", "excluded"):
            continue
        if not trials.newer(t, rv.search_date, ids):
            continue
        if m == "unknown":
            skipped.append((t["id"], "the readers disagree on a population trait this node specifies"))
            continue
        from v3 import trial_read
        bad = trial_read.unusable(t)
        if bad:
            skipped.append((t["id"], bad))
            continue
        tr, why = trials.trial_effect(t, outcome, r)
        (kept.append(tr) if tr else skipped.append((t["id"], why)))
    return kept, skipped


def _benefit_sign(outcome: str, r: dict) -> int:
    o = rules.item("outcomes", outcome)
    if r["effect_type"] in trials.RATIOS:
        return -1 if o["event"] == "unwanted" else 1
    conv = 1 if r.get("convention") != "control_minus_supplement" else -1
    return conv * (1 if o["direction"] == "higher_better" else -1)


def _repooled_result(r: dict, pool) -> dict:
    """The index result with the update re-pool's numbers (V3 §4 step 5)."""
    f = math.exp if r["effect_type"] in trials.RATIOS else (lambda x: x)
    return {**r, "estimate": f(pool.estimate), "ci_low": f(pool.ci[0]), "ci_high": f(pool.ci[1]),
            "k": pool.k, "n": pool.total_n or None,
            "i2_percent": None if pool.i2 is None else 100 * pool.i2}


def _for_result(items: list, r: dict) -> Optional[dict]:
    """The entry of a per-result list (grade_rob, value_types) for this pooled result."""
    return next((g for g in items
                 if (g["outcome_id"], g["effect_type"]) == (r.get("outcome_id"), r.get("effect_type"))
                 and math.isclose(g["estimate"], r["estimate"], abs_tol=1e-9)), None)


def grade_node(ingredient: str, outcome: str, node: dict, reviews: list[ReviewFacts],
               as_of: date, new_trials: Optional[list] = None) -> NodeGrade:
    """new_trials: the trial layer's reconciled trial records for this ingredient (any
    outcome, any node), or None when the trial layer did not run."""
    offers, refused = {}, []
    cands = []
    for rv in reviews:
        r, m, why = _offer(rv, outcome, node)
        if r is None:
            if why != "no result for this outcome":
                refused.append((rv.id, why))
            continue
        offers[rv.id] = r
        pop = {k: v for k, v in (r.get("population") or {}).items() if v}
        cands.append(selection.Review(rv.id, rv.critical_flaws, m, rv.search_date, r.get("k") or 0,
                                      r.get("n"), r.get("grade"), nodes.traits_matched(pop, node),
                                      r.get("designs")))
    notes = ([] if new_trials is not None
             else ["trials newer than the index review not checked (trial layer not run)"])
    if not cands:
        return NodeGrade(outcome, node["id"], _no_grade(outcome, refused), None, None, [], refused, notes)
    sel = selection.select(cands, as_of)
    refused += sel.refused
    if sel.index is None:
        return NodeGrade(outcome, node["id"], _no_grade(outcome, refused), None, None, [], refused, notes)
    r = offers[sel.index.id]
    rv = next(x for x in reviews if x.id == sel.index.id)
    design = {"rct_only": "rct", "includes_non_randomised": "observational"}.get(r.get("designs"), "unknown")
    vt = _for_result(rv.value_types, r)
    if vt:
        r = {**r, "value_type": vt["value_type"]}
    table_rows = trials.rows_for(r, rv.trial_rows)
    check = trials.check_table(r, table_rows) if rv.trial_rows else None
    n_flag, n_range = None, None
    if check is not None and check.usable and r.get("n") is None:
        ns = [(x.get("n_supplement"), x.get("n_control")) for x in table_rows]
        if trials.several_lines_per_trial(table_rows):
            # A trial with two comparisons shares its control arm: summing counts it twice.
            # certainty.imprecision.n_bound: the exact range may still decide the rule.
            n_range = trials.n_bounds(table_rows) if rules.rule("certainty.imprecision.n_bound") else None
            n_flag = ("a trial has several comparisons in the table; total N not summed"
                      + (f" (between {n_range[0]} and {n_range[1]})" if n_range else ""))
        elif all(a is not None and b is not None for a, b in ns):
            # The review prints no total N; its own per-trial table, used, prints every arm's n.
            r = {**r, "n": sum(a + b for a, b in ns)}
            n_flag = f"total N {r['n']} summed from the review's per-trial table"
    table_flags = []
    if check is not None and check.usable:
        # The review's own table, used (it re-pools to the printed estimate), answers what the
        # review does not print: k (distinct trials) and I^2 (q-based, as the rule defines it).
        if r.get("k") is None:
            r = {**r, "k": trials.distinct_trials(table_rows)}
            table_flags.append(f"k {r['k']} counted from the review's per-trial table")
        if r.get("i2_percent") is None and check.pool.i2 is not None:
            r = {**r, "i2_percent": 100 * check.pool.i2}
            table_flags.append(f"I^2 {check.pool.i2:.0%} computed from the review's per-trial table")
    upd, skipped, kept = trials.Update("none"), [], []
    if new_trials is not None:
        kept, skipped = _newer_trials(outcome, node, r, rv, check, new_trials)
        upd = trials.update(r, check, kept, _benefit_sign(outcome, r))
        if upd.mode == "repooled":
            r = _repooled_result(r, upd.pool)
    opposite = None
    if check is not None and check.usable:
        opposite = trials.opposite_directions(list(check.trials) + (list(kept) if upd.mode == "repooled" else []))
    share, share_src = trials.rob_share(r, check)
    if upd.mode == "repooled":
        share = upd.pool.rob_high_weight_share
        share_src = "weights" if share is not None else None
    review_rob = None
    if share is None:
        # certainty.rob.review_grade_fallback (founder 2026-11-20): the review's own GRADE call
        review_rob = (_for_result(rv.grade_rob, r) or {}).get("rating")
        if review_rob is not None and upd.mode != "repooled":
            share_src = "review_grade"
        else:
            review_rob = None
    ev = Evidence(design=design, design_disputed=bool(r.get("designs_disputed")),
                  adopted_grade=r.get("grade") if sel.adopt_grade else None,
                  k=r.get("k"), total_n=r.get("n"),   # None = not reported, never 0 trials
                  total_n_range=n_range if r.get("n") is None and upd.mode != "repooled" else None,
                  i2=None if r.get("i2_percent") is None else r["i2_percent"] / 100,
                  opposite_directions=opposite,
                  egger_p=r.get("egger_p"), form_rule=_form_rule(ingredient, r.get("forms") or []),
                  population_match=sel.index.node_match, review_quality_unknown=sel.quality_unknown,
                  rob_high_weight_share=share, rob_share_source=share_src, rob_review_grade=review_rob)
    inp, why = _grade_input(outcome, r, ev)
    if inp is None:
        refused.append((rv.id, why))
        return NodeGrade(outcome, node["id"], _no_grade(outcome, refused), rv.id, r, [], refused, notes)
    rec = grading.grade(inp).as_dict()
    graded_flags = len(rec["flags"])
    if sel.age_label:
        rec["flags"].append(sel.age_label)
    unstated = nodes.unstated_axes({k: v for k, v in (r.get("population") or {}).items() if v}, node)
    if unstated:
        # founder 2026-11-10: unknown_axis stays 'mixed' (direct), but the grade says so
        rec["flags"].append(f"population: the review does not state {', '.join(unstated)}; "
                            "assumed to include this group (nodes.json unknown_axis)")
    rec["flags"].extend(upd.flags)
    if n_flag:
        rec["flags"].append(n_flag)
    rec["flags"].extend(table_flags)
    if upd.override:
        rec["status"] = rules.rule("override.status")
    tinfo = {"table": None if check is None else ("used" if check.usable else check.reason),
             "rob_source": share_src, "newer_trials": None if new_trials is None else upd.mode,
             "incorporated": upd.incorporated, "not_incorporated": upd.not_incorporated,
             "direction": upd.direction, "override": upd.override, "not_usable": skipped}
    conc = [{"review": c.id, "estimate": offers[c.id].get("estimate"),
             "ci": [offers[c.id].get("ci_low"), offers[c.id].get("ci_high")],
             "effect_type": offers[c.id].get("effect_type")} for c in sel.concordance if c.id in offers]
    inputs = {"grade_input": asdict(inp), "extra_flags": rec["flags"][graded_flags:],
              "status_override": rec["status"] if upd.override else None}
    return NodeGrade(outcome, node["id"], rec, rv.id, r, conc, refused, notes, tinfo, inputs)
