"""
Magnitude axis (docs/V3.md §4 step 7; vocab/v3/rules.json magnitude.*,
mids.json). Everything here works on a BENEFIT-POSITIVE scale: a positive
number is a benefit.

Three scales:
  natural  outcome in its own unit, MID from mids.json (signed);
  smd      no natural MID: the table cut points (trivial below 0.2, large 0.5);
  ratio    yes/no outcome: log scale, benefit = -ln(ratio) for an unwanted
           event, MID = -ln(rr_benefit) (binary_outcomes fallback, signed).
"""
from __future__ import annotations

import math
from dataclasses import dataclass

from v3 import rules


@dataclass(frozen=True)
class Scale:
    kind: str           # natural | smd | ratio
    half: float         # the 0.5 M boundary (smd: 0.2)
    full: float         # the M boundary (smd: 0.5)
    harm: float         # estimate <= -harm with CI below 0 -> harm flag
    unit: str = ""
    source: str = ""


def scale_for(outcome: str, kind: str, vocab_dir=None) -> Scale:
    if kind == "smd":
        fb = rules.rule("magnitude.smd_fallback", vocab_dir)
        return Scale("smd", fb["trivial_below"], fb["large_at"], fb["large_at"], "SD", "smd_fallback")
    if kind == "ratio":
        b = rules.item("mids", "binary_outcomes", vocab_dir)["fallback"]
        m = -math.log(b["rr_benefit"])
        return Scale("ratio", m / 2, m, math.log(b["rr_harm"]), "log RR", "binary_outcomes fallback")
    if kind == "natural":
        v = rules.item("mids", outcome, vocab_dir)
        if not isinstance(v, dict) or isinstance(v.get("mid"), bool) \
                or not isinstance(v.get("mid"), (int, float)):
            raise ValueError(f"outcome {outcome!r} has no natural-unit MID; use the smd scale")
        return Scale("natural", v["mid"] / 2, v["mid"], v["mid"], v.get("unit", ""), f"mids.json {outcome}")
    raise ValueError(f"unknown scale {kind!r}")


def natural_direction(outcome: str, vocab_dir=None) -> int:
    """+1 when higher is better, -1 when lower is better (mids.json direction)."""
    v = rules.item("mids", outcome, vocab_dir)
    return -1 if isinstance(v, dict) and v.get("direction") == "lower_better" else 1


def or_to_rr(odds_ratio: float, acr: float) -> float:
    """rules.json measures.or_to_rr (Cochrane Handbook 15.4.4.4)."""
    if not (0 < acr < 1):
        raise ValueError("control-arm risk must be in (0, 1)")
    return odds_ratio / (1 - acr * (1 - odds_ratio))


def benefit_positive_ratio(ratio: float, lo: float, hi: float,
                           event: str = "unwanted") -> tuple[float, float, float]:
    """Log scale, benefit-positive. An unwanted event (fracture, death): benefit =
    -ln(ratio), the CI bounds swap. A wanted event (responders with fewer cramps,
    outcomes.json 'event': 'wanted'): benefit = +ln(ratio)."""
    if event == "wanted":
        return math.log(ratio), math.log(lo), math.log(hi)
    if event != "unwanted":
        raise ValueError(f"event must be 'wanted' or 'unwanted', got {event!r}")
    return -math.log(ratio), -math.log(hi), -math.log(lo)


def category(est: float, lo: float, hi: float, s: Scale) -> str:
    """rules.json magnitude.rules, first match wins (magnitude.order)."""
    if lo > hi:
        raise ValueError("CI lower bound above upper bound")
    if est >= s.full and lo > 0:
        return "large"
    if s.half <= est < s.full and lo > 0:
        return "small"
    if lo <= 0 and hi < s.half:
        return "null"
    if est < s.half and hi < s.full:
        return "trivial"
    return "uncertain"


def harm_flag(est: float, hi: float, s: Scale) -> bool:
    return est <= -s.harm and hi < 0


def crosses_boundary(lo: float, hi: float, s: Scale) -> bool:
    """certainty.imprecision.ci_rule: the CI crosses 0.5 M or M (strictly inside)."""
    return any(lo < b < hi for b in (s.half, s.full))
