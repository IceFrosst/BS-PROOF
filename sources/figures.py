"""
Figures of an open-access PMC article: the list (from the cached JATS) and the
image bytes (PMC's article instance, disk-cached). Deterministic HTTP, no model.
Founder decision 2026-10-28 (figure route; pilot 2026-10-26 in
scripts/experiments/figure_pilot.py).
"""
from __future__ import annotations

import hashlib
import re
import xml.etree.ElementTree as ET

from sources import fulltext
from sources.http import CACHE_DIR, _headers
from sources.ratelimit import throttle

_XLINK = "{http://www.w3.org/1999/xlink}href"
_MAGIC = {b"\xff\xd8\xff": "image/jpeg", b"\x89PNG": "image/png", b"GIF8": "image/gif"}
# The model API takes at most 5 MB per image; a larger publisher file falls back to PMC's.
MAX_IMAGE_BYTES = 4_500_000


def _media(data: bytes) -> str | None:
    # WebP: measured 2026-11-21, doi:10.3389/fnut.2026.1919884 ships its figures as .webp
    # only; without this every one of them read as "could not be fetched".
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return next((t for m, t in _MAGIC.items() if data.startswith(m)), None)


def figures(pmcid: str | None) -> list[dict]:
    """[{"id", "caption", "href"}] for every figure with a caption and a
    graphic; [] when the article has no JATS."""
    xml = fulltext.fetch_xml(pmcid) if pmcid else None
    if not xml:
        return []
    try:
        root = ET.fromstring(xml)
    except ET.ParseError:
        return []
    out = []
    for fig in root.iter("fig"):
        cap, graphic = fig.find("caption"), fig.find(".//graphic")
        if cap is None or graphic is None or not graphic.get(_XLINK):
            continue
        href = graphic.get(_XLINK)
        out.append({"id": fig.get("id"), "caption": re.sub(r"\s+", " ", "".join(cap.itertext())).strip(),
                    "href": href if "." in href.rsplit("/", 1)[-1] else href + ".jpg"})
    return out


def _fetch(url: str, cache_name: str, timeout: int) -> tuple[str, bytes] | None:
    cache = CACHE_DIR / f"fig_{hashlib.sha256(cache_name.encode()).hexdigest()[:24]}.bin"
    if cache.exists():
        data = cache.read_bytes()
    else:
        import httpx
        try:
            throttle(url)
            r = httpx.get(url, headers=_headers(url), timeout=timeout, follow_redirects=True)
        except httpx.HTTPError:
            return None
        if r.status_code >= 400:
            return None
        data = r.content
        if _media(data) is None:
            return None
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(data)
    media = _media(data)
    return (media, data) if media else None


def image(pmcid: str, href: str, *, timeout: int = 60) -> tuple[str, bytes] | None:
    """(media_type, bytes) of one figure, or None when it cannot be fetched."""
    url = f"https://pmc.ncbi.nlm.nih.gov/articles/instance/{pmcid.removeprefix('PMC')}/bin/{href}"
    return _fetch(url, f"{pmcid}/{href}", timeout)


# Frontiers serves its figures at about 2.5x PMC's width. Measured 2026-11-20 (creatine
# memory review doi:10.3389/fnut.2024.1424972, g007): PMC 767 px, frontiersin.org
# image_m 1906 px. At 767 px two readers disagreed on 3 of 36 forest-plot lines. The
# article folder carries a revision suffix ("-HTML-r1"); each is tried in turn.
FRONTIERS_PREFIX = "10.3389/"
FRONTIERS_FOLDERS = ("-HTML-r1", "-HTML", "-HTML-r2", "-HTML-r3")


def publisher_image(doi: str | None, href: str, *, timeout: int = 60) -> tuple[str, bytes] | None:
    """A sharper copy of one figure from the publisher, when known (Frontiers); else None."""
    if not doi or not doi.lower().startswith(FRONTIERS_PREFIX):
        return None
    m = re.match(r"(.+?)-g\d+", href)
    number = doi.rsplit(".", 1)[-1]
    if not m or not number.isdigit():
        return None
    for folder in FRONTIERS_FOLDERS:
        url = (f"https://www.frontiersin.org/files/Articles/{number}/{m.group(1)}{folder}/image_m/"
               f"{href.rsplit('/', 1)[-1]}")
        got = _fetch(url, url, timeout)
        if got:
            return got if len(got[1]) <= MAX_IMAGE_BYTES else None
    return None
