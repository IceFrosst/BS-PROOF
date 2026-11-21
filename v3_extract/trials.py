"""
Newer trials for the trial layer (docs/V3.md §12 stage 4; milestone M4): randomised
trials of the ingredient, per outcome, first published after the earliest index
review search date for that outcome. Deterministic HTTP (Europe PMC); the models
screen and read them (v3_extract.agents), v3.trial_read reconciles, and
v3.reviews.grade_node decides per node which trials are newer than ITS index review
(rules.json trials.window).
"""
from __future__ import annotations

from v3 import primitives as P
from v3_extract import retrieve

TRIAL_SECTIONS = ("methods", "results", "limitations")

# Retrieval terms per outcome (title or abstract), for recall: the screeners decide
# what a trial reports. Operational, not a grading constant. Measured 2026-11-20
# (Europe PMC hit counts with the RCT filter, since each outcome's index search date):
# creatine lean mass 14, strength 15, memory 14; vitamin D strength since 2010 179,
# power 22, any fracture 17, hip fracture 0, falls 14, mortality since 2018 109,
# respiratory infection since 2015 99.
SEARCH_TERMS = {
    "lean_body_mass": ("lean mass", "lean body mass", "fat-free mass", "fat free mass", "muscle mass",
                       "body composition"),
    "muscle_strength": ("strength", "1RM", "one-repetition maximum", "handgrip", "grip strength", "torque"),
    "muscle_power": ("power", "jump", "Wingate", "sprint"),
    "memory": ("memory", "cognition", "cognitive"),
    "fracture_any": ("fracture", "fractures"),
    "hip_fracture": ("hip fracture", "hip fractures"),
    "falls": ("falls", "fall", "falling"),
    "mortality_all_cause": ("mortality", "death", "deaths"),
    "respiratory_infection": ("respiratory infection", "respiratory infections", "respiratory tract infection",
                              "respiratory tract infections", "influenza", "common cold", "COVID-19", "pneumonia"),
    "depressive_symptoms": ("depression", "depressive"),
    "blood_pressure_systolic": ("blood pressure", "hypertension"),
}

RCT_FILTER = '(PUB_TYPE:"Randomized Controlled Trial" OR TITLE:"randomized" OR TITLE:"randomised")'


def query(ingredient: str, outcome_id: str, since: str, until: str) -> str:
    term = P.search_term(ingredient)
    q = f'TITLE:"{term}"'
    for marker in retrieve.MARKER_TITLES.get(ingredient, ()):
        q += f' NOT TITLE:"{marker}"'
    terms = SEARCH_TERMS.get(outcome_id) or ()
    oc = " OR ".join(f'TITLE:"{t}" OR ABSTRACT:"{t}"' for t in terms)
    return (f"({q})" + (f" AND ({oc})" if oc else "") + f" AND {RCT_FILTER} AND SRC:MED AND LANG:eng"
            f" AND FIRST_PDATE:[{since} TO {until}]"
            ' NOT PUB_TYPE:"Review" NOT PUB_TYPE:"Meta-Analysis" NOT PUB_TYPE:"Systematic Review"')


def trial_id(record: dict) -> str:
    return (record.get("doi") and f"doi:{record['doi'].lower()}") or f"pmid:{record.get('pmid')}"


def discover(ingredient: str, windows: dict, until: str, *, max_records: int = 400) -> list[dict]:
    """windows: outcome id -> ISO date (the earliest index search date for it). One record
    per trial publication (DOI, else PMID; registry ids collapse papers of one trial), with
    `published` (Europe PMC firstPublicationDate) and the outcomes it was found for."""
    by_id: dict = {}
    for outcome, since in sorted(windows.items()):
        for raw in P.search(query(ingredient, outcome, since, until), max_records=max_records):
            r = P.normalise(raw)
            if r.get("is_synthesis"):
                continue
            rid = trial_id(r)
            if rid not in by_id:
                by_id[rid] = {**r, "id": rid, "published": raw.get("firstPublicationDate"),
                              "abstract_plain": retrieve.plain(r.get("abstract")), "found_for": []}
            by_id[rid]["found_for"].append(outcome)
    # Papers of one trial (same registry id, else DOI / PMID / fingerprint) collapse to
    # the first published one (the main report; later papers are usually secondary
    # analyses), keeping every outcome it was found for. Not P.dedup: it keeps the
    # record with the most fields, which can be a secondary paper.
    groups: dict = {}
    for r in by_id.values():
        kind, cid = P.canonical_id(r)
        groups.setdefault(f"{kind}:{cid}", []).append(r)
    out = []
    for group in groups.values():
        group.sort(key=lambda r: (r.get("published") or "9999", r["id"]))
        first = dict(group[0])
        first["found_for"] = sorted({o for r in group for o in r["found_for"]})
        first["other_papers"] = [r["id"] for r in group[1:]]
        out.append(first)
    return sorted(out, key=lambda r: r["id"])


def text(record: dict) -> tuple[str, str]:
    return retrieve.text(record, sections=TRIAL_SECTIONS)


# ------------------------------------------- the index review's own trials (weight bound)

def _fold(s: str) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFKD", s or "") if not unicodedata.combining(c)).lower()


def label_parts(label: str, year) -> tuple[str, int | None]:
    """'LeBoff 2022' -> ('leboff', 2022); 'Bischoff-Ferrari 2016' -> ('bischoff-ferrari', 2016);
    'Pham‡' -> ('pham', None)."""
    import re
    m = re.match(r"\s*([^\W\d_][\w'’-]*)", label or "")
    surname = _fold(m.group(1)).strip("-'’") if m else ""
    if year is None:
        y = re.search(r"\b(19\d{2}|20\d{2})", label or "")
        year = int(y.group(1)) if y else None
    return surname, year


def identify(label: str, year, ingredient: str, outcome_id: str) -> tuple[dict | None, str]:
    """The paper of one trial in an index review's forest plot, from its label: first author
    and year, the ingredient, randomised, and the outcome in the title or abstract. Exactly
    one such paper, or none is chosen (never the 'most likely' one)."""
    surname, year = label_parts(label, year)
    if not surname or year is None:
        return None, "label gives no first author and year"
    term = P.search_term(ingredient)
    terms = SEARCH_TERMS.get(outcome_id) or ()
    oc = " OR ".join(f'TITLE:"{t}" OR ABSTRACT:"{t}"' for t in terms)
    q = (f'AUTH:"{surname}" AND PUB_YEAR:{year} AND (TITLE:"{term}" OR ABSTRACT:"{term}")'
         + (f" AND ({oc})" if oc else "") + f" AND {RCT_FILTER} AND SRC:MED")
    hits = []
    for raw in P.search(q, max_records=25):
        r = P.normalise(raw)
        if r.get("is_synthesis") or not _fold(r.get("first_author") or "").startswith(surname):
            continue
        hits.append({**r, "id": trial_id(r), "published": raw.get("firstPublicationDate")})
    if len(hits) == 1:
        return hits[0], ""
    return None, ("no paper found" if not hits else f"{len(hits)} candidate papers: not identified")
