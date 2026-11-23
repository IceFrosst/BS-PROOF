"""
The only door from v3 into v2 code (docs/V3.md §4, principle 3).

Every other v3 module imports v2 functionality from here, never from
`pipeline` or `sources` directly, so the allowlist below is the complete list
of what v3 inherits. `pipeline.invariants.v3_import_problems` fails on any v3
import of a v2 module that is not listed in ALLOWED_V2_MODULES, and on any
import of a listed module from outside this file.

Each entry is re-verified by tests that do NOT use v2's own tests:
tests/test_v3_primitives.py (published reference outputs and an independent
re-implementation).

The meta-analysis numbers v3 inherits, as measured 2026-11-09 on metafor's BCG
vaccine example (tests/test_v3_primitives.py):
  * REML tau^2, Q, estimate, SE and Wald CI match metafor to 4 decimals.
  * I^2 is the Q-based definition (Q-df)/Q = 92.12 %. metafor's REML output
    prints the tau^2-based one, 92.22 %. Which one v3 uses is
    vocab/v3/rules.json certainty.inconsistency.i2_definition (open).
  * Hedges' g variance uses g in the second term (1/n1 + 1/n2 + g^2/(2N)),
    as metafor's escalc "SMD" does, not J^2 x var(d).
"""
from __future__ import annotations

# module -> why v3 may use it. Sources (HTTP clients) join at M3, when v3
# first retrieves anything; they are not imported before they are needed.
ALLOWED_V2_MODULES: dict[str, str] = {
    "pipeline.meta_effects": "REML tau^2, Hartung-Knapp, Hedges' g, inverse-variance pooling; "
                             "checked against metafor's BCG output and an independent REML",
    "pipeline.dedup": "registry-id / DOI / PMID trial identity; checked by independent cases",
    # Added at M3 (docs/V3.md §11): retrieval of reviews. HTTP and parsing only,
    # no grading logic; tests/test_v3_reviews.py checks the parts v3 relies on
    # (search term, JATS sections and tables, the 'fetch failed is not absent' rule).
    "sources.europepmc": "Europe PMC search and record normalisation (discovery of reviews)",
    "sources.fulltext": "JATS full text, sections and tables; the open-access text ladder",
    "sources.http": "SourceError: a failed fetch raises, never reads as 'no text'",
    # Added at M4 (docs/V3.md §12, 2026-11-20): index reviews print per-trial data only
    # in forest plots and RoB figures. HTTP only: the figure list from JATS and the
    # image bytes (disk-cached); v2's figure route (pipeline/figure.py) is NOT used.
    "sources.figures": "figure captions and image bytes of an open-access PMC article "
                       "(or the publisher's sharper copy, Frontiers)",
}

from pipeline.meta_effects import (  # noqa: E402
    EffectEstimate,
    MetaAnalysisResult,
    hartung_knapp_variance,
    hedges_g,
    heterogeneity_q,
    i_squared,
    inverse_variance_pool,
    random_effects_meta_analysis,
    reml_tau2,
)
from pipeline.dedup import canonical_id, dedup, registry_id  # noqa: E402
from sources.europepmc import normalise, search, search_term  # noqa: E402
from sources.fulltext import abstract, best_text, extract_tables, fetch_xml, sections  # noqa: E402
from sources.http import CACHE_DIR, SourceError  # noqa: E402
from sources.figures import figures, image, publisher_image  # noqa: E402

__all__ = [
    "ALLOWED_V2_MODULES",
    "EffectEstimate", "MetaAnalysisResult", "hartung_knapp_variance", "hedges_g",
    "heterogeneity_q", "i_squared", "inverse_variance_pool",
    "random_effects_meta_analysis", "reml_tau2",
    "canonical_id", "dedup", "registry_id", "figures", "image", "publisher_image",
    "normalise", "search", "search_term",
    "abstract", "best_text", "extract_tables", "fetch_xml", "sections", "SourceError", "CACHE_DIR",
]
