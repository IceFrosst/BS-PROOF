"""
Europe PMC: search and record normalisation. NO MODEL MAY ENTER THIS FILE.

This is the discovery layer. It answers "which papers exist for this ingredient"
and "is the full text reachable", and it emits records in the shape
`pipeline.dedup.canonical_id` expects.

v2 searched trials only (docs/history/v2-method.md §3). v3 searches systematic reviews
(`v3_extract/retrieve.py`) and newer trials (`v3_extract/trials.py`) through the
functions here.
"""
from __future__ import annotations
import re

from sources.http import get_json

SEARCH = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"

SYNTHESIS_TAGS = ("meta-analysis", "systematic review", "review")
_REG_IN_TEXT = re.compile(r"(NCT\d{8}|ISRCTN\d{6,8}|ChiCTR[-A-Z0-9]{6,}"
                          r"|CTRI/\d{4}/\d+/\d+|UMIN\d{6,9})", re.I)


def search_term(ingredient: str) -> str:
    """
    A vocab ID is not a search term.

    MEASURED 2026-08-09. Vocab ids are snake_case and were passed verbatim into
    quoted phrases like TITLE:"vitamin_d". Europe PMC treats the underscore as
    part of the token, so it matches almost nothing:

        discover("vitamin_d")      ->  1 record
        discover("vitamin D")      ->  full page
        discover("cholecalciferol")->  full page

    SEVEN of the 19 ingredients in vocab/form.json carry an underscore --
    beta_carotene, folic_acid, ginkgo_biloba, omega_3, vitamin_c, vitamin_d,
    vitamin_e -- so 37% of the vocabulary was silently unretrievable. Every run
    to date used creatine or magnesium, which are single words, and therefore
    never exposed it. The failure mode is '0 trials found', which reads exactly
    like 'this ingredient has no evidence'.

    Only the QUERY TEXT changes. Records keep the vocab id as their ingredient,
    so ECU keys and storage are untouched.
    """
    return " ".join(ingredient.strip().split("_")).strip()


def search(query: str, *, page_size: int = 100, max_records: int = 1000) -> list[dict]:
    out, cursor = [], "*"
    while len(out) < max_records:
        page = get_json(SEARCH, {"query": query, "format": "json",
                                 "pageSize": min(page_size, max_records - len(out)),
                                 "cursorMark": cursor, "resultType": "core"})
        hits = page.get("resultList", {}).get("result", [])
        if not hits:
            break
        out.extend(hits)
        nxt = page.get("nextCursorMark")
        if not nxt or nxt == cursor:
            break
        cursor = nxt
    return out[:max_records]


def is_synthesis(rec: dict) -> bool:
    tags = [t.lower() for t in (rec.get("pubTypeList", {}) or {}).get("pubType", [])]
    return any(any(s in t for s in SYNTHESIS_TAGS) for t in tags)


def oa_status(rec: dict) -> str:
    if rec.get("isOpenAccess") == "Y" or rec.get("inEPMC") == "Y" or rec.get("pmcid"):
        return "full_text"
    return "abstract_only"


def free_fulltext_urls(rec: dict) -> list[dict]:
    urls = (rec.get("fullTextUrlList") or {}).get("fullTextUrl", [])
    out = []
    for u in urls:
        if (u.get("availability") or "").lower() in ("free", "open access"):
            out.append({"url": u.get("url"),
                        "style": (u.get("documentStyle") or "").lower(),
                        "site": u.get("site")})
    return out


def mesh_terms(rec: dict) -> list[str]:
    heads = (rec.get("meshHeadingList", {}) or {}).get("meshHeading", [])
    return [h.get("descriptorName") for h in heads if h.get("descriptorName")]


def registry_ids(rec: dict) -> list[str]:
    found = []
    accs = (rec.get("fullTextIdList", {}) or {}).get("fullTextId", [])
    for block in (rec.get("abstractText") or "", " ".join(accs)):
        found += [m.group(1) for m in _REG_IN_TEXT.finditer(block)]
    seen, unique = set(), []
    for f in found:
        u = f.upper()
        if u not in seen:
            seen.add(u); unique.append(f)
    return unique


def normalise(rec: dict) -> dict:
    regs = registry_ids(rec)
    authors = rec.get("authorString") or ""
    return {
        "source": "europepmc",
        "pmid": rec.get("pmid"),
        "pmcid": rec.get("pmcid"),
        "doi": rec.get("doi"),
        "registration_id": regs[0] if regs else None,
        "all_registration_ids": regs,
        "title": rec.get("title"),
        "journal": ((rec.get("journalInfo") or {}).get("journal") or {}).get("title"),
        "year": int(rec["pubYear"]) if str(rec.get("pubYear") or "").isdigit() else None,
        "first_author": authors.split(",")[0].strip() or None,
        "abstract": rec.get("abstractText"),
        "is_synthesis": is_synthesis(rec),
        "oa": oa_status(rec),
        "open_access": rec.get("isOpenAccess"),     # Europe PMC's own flag: Y | N | None
        "pub_types": (rec.get("pubTypeList", {}) or {}).get("pubType", []),
        "mesh_terms": mesh_terms(rec),
        "full_text_urls": free_fulltext_urls(rec),
        "n": None,
        "country": None,
        "dose_text": None,
    }


