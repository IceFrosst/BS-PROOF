"""Find systematic reviews / meta-analyses of one ingredient and read their text."""
from __future__ import annotations

import hashlib
import re

from v3 import primitives as P

SR_FILTER = ('(PUB_TYPE:"Meta-Analysis" OR PUB_TYPE:"Systematic Review" OR TITLE:"meta-analysis" '
             'OR TITLE:"meta analysis" OR TITLE:"systematic review")')
REVIEW_SECTIONS = ("methods", "results", "discussion", "limitations")


# Marker mentions that share the ingredient's word (v2 measured the same trap in its
# relevance gate: "creatine kinase", "creatine clearance" are lab markers, not the supplement).
MARKER_TITLES = {"creatine": ("creatine kinase", "creatine clearance")}
# Other names a review may put in its title instead of the ingredient (DECISIONS O6).
# Measured 2026-12-12 (Europe PMC, reviews): TITLE:"omega 3" 662; with these 874 (84 more
# say only "fish oil", 73 only "n-3 fatty acids").
TITLE_SYNONYMS = {"omega_3": ("omega-3", "fish oil", "n-3 fatty acids", "n-3 polyunsaturated",
                              "eicosapentaenoic", "docosahexaenoic", "krill oil", "marine omega")}


def query(ingredient: str, extra_terms: tuple[str, ...] = ()) -> str:
    """The ingredient in the TITLE (a review that pools it names it there), AND any
    outcome terms in title or abstract, AND a review/meta-analysis filter."""
    term = P.search_term(ingredient)
    q = " OR ".join(f'TITLE:"{t}"' for t in (term, *TITLE_SYNONYMS.get(ingredient, ())))
    if ingredient in TITLE_SYNONYMS:
        q = f"({q})"
    for marker in MARKER_TITLES.get(ingredient, ()):
        q += f' NOT TITLE:"{marker}"'
    if extra_terms:
        # Europe PMC phrase search does not match plurals: "respiratory infection" missed
        # Jolliffe 2025 ("...acute respiratory infections", 40 RCTs; vitamin D run
        # 2026-11-13). Each term also matches its plural.
        forms = [f for t in extra_terms for f in (t, t if t.endswith("s") else t + "s")]
        q += " AND (" + " OR ".join(f'TITLE:"{t}" OR ABSTRACT:"{t}"' for t in dict.fromkeys(forms)) + ")"
    return f"({q}) AND {SR_FILTER} AND SRC:MED AND LANG:eng"


# Cochrane treats text mining of its reviews as commercial reuse and warns that
# uploading them to generative AI "may infringe copyright" (docs/Supplement grading
# method.md, data layer; docs/V3.md §3). No model ever sees a Cochrane review's text,
# abstract included: such reviews are listed as cited, not ingested.
COCHRANE_DOI_PREFIX = "10.1002/14651858."


def is_cochrane(record: dict) -> bool:
    return (record.get("doi") or "").lower().startswith(COCHRANE_DOI_PREFIX)


# A retracted paper, or the notice retracting one, is never read (vitamin C run
# 20261212_150640 read "Extra Dose of Vitamin C ... Shortens the Common Cold", Hindawi 2018,
# retracted 2023; Europe PMC types it "Retracted Publication", the notice "Retraction of
# Publication"). The title prefix catches a notice whose types are missing.
RETRACTION_TYPES = ("retracted publication", "retraction of publication", "retraction notice")
RETRACTION_TITLES = ("retracted:", "retraction:", "retraction note", "retraction notice")


def is_retracted(record: dict) -> bool:
    types = {str(t).strip().lower() for t in record.get("pub_types") or ()}
    title = (record.get("title") or "").strip().lower()
    return bool(types & set(RETRACTION_TYPES)) or title.startswith(RETRACTION_TITLES)


def discover(ingredient: str, *, extra_terms: tuple[str, ...] = (), max_records: int = 400) -> list[dict]:
    """Normalised records, one per publication (DOI, else PMID)."""
    seen, out = set(), []
    for rec in P.search(query(ingredient, extra_terms), max_records=max_records):
        r = P.normalise(rec)
        key = (r.get("doi") or "").lower() or r.get("pmid")
        if key and key not in seen:
            seen.add(key)
            out.append(r)
    return out


def plain(html_text) -> str:
    """Europe PMC abstracts carry HTML (<h4>Background</h4>); quotes are checked against plain text."""
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html_text or "")).strip()


def review_id(record: dict) -> str:
    return (record.get("doi") and f"doi:{record['doi'].lower()}") or f"pmid:{record.get('pmid')}"


def _tables_text(tables: list[dict]) -> str:
    parts = []
    for t in tables:
        head = " ".join(x for x in (t.get("label"), t.get("caption")) if x)
        rows = "\n".join(" | ".join(r) for r in t["rows"])
        parts.append(f"[TABLE] {head}\n{rows}")
    return "\n\n".join(parts)


def _pin_path(record: dict, sections: tuple[str, ...]):
    key = record.get("doi") or record.get("pmid") or record.get("pmcid")
    if not key:
        return None
    h = hashlib.sha256(f"{str(key).lower()}|{','.join(sections)}".encode()).hexdigest()[:24]
    return P.CACHE_DIR / f"v3text_{h}.txt"


def text(record: dict, sections: tuple[str, ...] = REVIEW_SECTIONS) -> tuple[str, str]:
    """(text, tier) as _read gives it, pinned once read in full: a paper's full text,
    once read, is what every later run reads.

    Measured 2026-11-23 (vitamin D, cache-only re-runs 20261123_033746 and _044017): the
    same review, doi:10.1007/s11606-024-08933-1 (Europe PMC isOpenAccess = N, fullTextXML
    http 500), read as full text in one run (31,955 chars, its PDF from a free Europe PMC
    link) and as abstract only in the next, because Europe PMC's search response listed
    that link once and not the next time. Its AMSTAR and index-review choice flipped and
    four grades changed source. An abstract-only read is never pinned (a later run may
    still find the full text)."""
    pin = _pin_path(record, sections)
    if pin is not None and pin.exists():
        return pin.read_text(encoding="utf-8"), "full_text"
    body, tier = _read(record, sections)
    if pin is not None and tier == "full_text":
        pin.parent.mkdir(parents=True, exist_ok=True)
        pin.write_text(body, encoding="utf-8")
    return body, tier


def _read(record: dict, sections: tuple[str, ...] = REVIEW_SECTIONS) -> tuple[str, str]:
    """(text, tier): abstract + the given sections (a review's by default; a trial's,
    v3_extract.trials.TRIAL_SECTIONS) + tables when open; else the ladder; else the
    abstract alone. A failed fetch raises SourceError (never 'no text')."""
    abs_text = plain(record.get("abstract"))
    not_open = record.get("open_access") == "N"
    try:
        # One attempt for a not-open record (a cached copy is still read first).
        xml = (P.fetch_xml(record["pmcid"], **({"retries": 1} if not_open else {}))
               if record.get("pmcid") else None)
    except P.SourceError:
        # Measured 2026-11-13 (vitamin D run): Europe PMC answers fullTextXML with a
        # permanent http 500 (not 404) for records it lists in PMC but flags
        # isOpenAccess = N; 12 of 12 such failures. 2026-11-19: the same records
        # answered 503 or timed out instead (5 of 5), and the run wrote no report.
        # fullTextXML serves the open-access subset only, so for a record Europe PMC
        # flags isOpenAccess = N any failure there means "no open XML"; the ladder
        # below still tries the free copies. A failure on any other record still
        # raises (never "no text").
        if not not_open:
            raise
        xml, record = None, {**record, "pmcid": None}   # the ladder must not ask again
    if xml:
        sec = P.sections(xml)
        body = [f"[{k.upper()}]\n{sec[k]}" for k in sections if k in sec]
        if body:
            tables = _tables_text(P.extract_tables(xml))
            parts = [f"[ABSTRACT]\n{P.abstract(xml) or abs_text}", *body] + ([tables] if tables else [])
            return "\n\n".join(parts), "full_text"
    body, tier = P.best_text(record, prefer=sections)
    if tier == "full_text":
        return f"[ABSTRACT]\n{abs_text}\n\n{body}", "full_text"
    return f"[ABSTRACT]\n{abs_text}", "abstract_only"
