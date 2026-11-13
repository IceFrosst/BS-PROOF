"""Find systematic reviews / meta-analyses of one ingredient and read their text."""
from __future__ import annotations

import re

from v3 import primitives as P

SR_FILTER = ('(PUB_TYPE:"Meta-Analysis" OR PUB_TYPE:"Systematic Review" OR TITLE:"meta-analysis" '
             'OR TITLE:"meta analysis" OR TITLE:"systematic review")')
REVIEW_SECTIONS = ("methods", "results", "discussion", "limitations")


# Marker mentions that share the ingredient's word (v2 measured the same trap in its
# relevance gate: "creatine kinase", "creatine clearance" are lab markers, not the supplement).
MARKER_TITLES = {"creatine": ("creatine kinase", "creatine clearance")}


def query(ingredient: str, extra_terms: tuple[str, ...] = ()) -> str:
    """The ingredient in the TITLE (a review that pools it names it there), AND any
    outcome terms in title or abstract, AND a review/meta-analysis filter."""
    term = P.search_term(ingredient)
    q = f'TITLE:"{term}"'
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


def text(record: dict) -> tuple[str, str]:
    """(text, tier): abstract + review sections + tables when open; else the ladder;
    else the abstract alone. A failed fetch raises SourceError (never 'no text')."""
    abs_text = plain(record.get("abstract"))
    try:
        xml = P.fetch_xml(record.get("pmcid")) if record.get("pmcid") else None
    except P.SourceError as e:
        # Measured 2026-11-13 (vitamin D run): Europe PMC answers fullTextXML with a
        # permanent http 500 (not 404) for records it lists in PMC but flags
        # isOpenAccess = N; 12 of 12 such failures. Only for that confirmed flag
        # is the 500 read as "no open XML"; the ladder below still tries the free
        # copies. A 5xx on any other record still raises (never "no text").
        if not (getattr(e, "status", None) == 500 and record.get("open_access") == "N"):
            raise
        xml, record = None, {**record, "pmcid": None}   # the ladder must not ask again
    if xml:
        sec = P.sections(xml)
        body = [f"[{k.upper()}]\n{sec[k]}" for k in REVIEW_SECTIONS if k in sec]
        if body:
            tables = _tables_text(P.extract_tables(xml))
            parts = [f"[ABSTRACT]\n{P.abstract(xml) or abs_text}", *body] + ([tables] if tables else [])
            return "\n\n".join(parts), "full_text"
    body, tier = P.best_text(record, prefer=REVIEW_SECTIONS)
    if tier == "full_text":
        return f"[ABSTRACT]\n{abs_text}\n\n{body}", "full_text"
    return f"[ABSTRACT]\n{abs_text}", "abstract_only"
