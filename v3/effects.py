"""
One trial's effect from its arm numbers (docs/V3.md §4 step 5, the trial layer).

The readers copy arm numbers with quotes; the effect is computed here, never by a
model. Formulas (Borenstein et al., Introduction to Meta-Analysis, 2009, ch. 4-5;
Cochrane Handbook 6.5 and 10.4.4.2):

    MD      m1 - m2,                          var = sd1^2/n1 + sd2^2/n2
    SMD     Hedges' g via v3.primitives (metafor escalc 'SMD' variance, V3 §8)
    log RR  ln((a/n1) / (c/n2)),              var = 1/a - 1/n1 + 1/c - 1/n2
            with 0.5 added to every cell only when a cell is 0; both arms without
            events (or both all events) give no estimate (Handbook 10.4.4.2)

Arm 1 is always the supplement, arm 2 the control. `oriented` turns the raw
effect benefit-positive for the outcome (mids/outcomes direction), which is the
scale v3.selection.Trial and the update re-pool use.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Optional

from v3 import primitives, rules


@dataclass(frozen=True)
class Effect:
    measure: str            # MD | SMD | logRR
    effect: float           # supplement vs control, raw sign (not yet oriented)
    variance: float
    n: int                  # participants analysed, both arms
    corrected: bool = False # 0.5 continuity correction applied (logRR)


def md(m1: float, sd1: float, n1: int, m2: float, sd2: float, n2: int) -> Effect:
    if min(n1, n2) < 1 or min(sd1, sd2) < 0:
        raise ValueError("arm sizes must be >= 1 and SDs >= 0")
    var = sd1 ** 2 / n1 + sd2 ** 2 / n2
    if var <= 0:
        raise ValueError("both SDs are zero")
    return Effect("MD", m1 - m2, var, n1 + n2)


def smd(m1: float, sd1: float, n1: int, m2: float, sd2: float, n2: int) -> Effect:
    g = primitives.hedges_g(m1, sd1, n1, m2, sd2, n2)
    return Effect("SMD", g.g, g.variance, n1 + n2)


def log_rr(e1: int, n1: int, e2: int, n2: int) -> Optional[Effect]:
    """None when neither arm, or both arms entirely, had the event (no information)."""
    if not (0 <= e1 <= n1 and 0 <= e2 <= n2) or min(n1, n2) < 1:
        raise ValueError("events must lie in [0, n] and n >= 1")
    if (e1 == 0 and e2 == 0) or (e1 == n1 and e2 == n2):
        return None
    corrected = 0 in (e1, n1 - e1, e2, n2 - e2)
    a, c, t1, t2 = (e1 + 0.5, e2 + 0.5, n1 + 1, n2 + 1) if corrected else (e1, e2, n1, n2)
    return Effect("logRR", math.log((a / t1) / (c / t2)), 1 / a - 1 / t1 + 1 / c - 1 / t2,
                  n1 + n2, corrected)


def oriented(e: Effect, outcome: str, vocab_dir=None) -> float:
    """Benefit-positive, by outcomes.json (as v3.reviews._grade_input): a continuous
    outcome by its direction; for a yes/no outcome a lower risk is a benefit when the
    event is unwanted."""
    o = rules.item("outcomes", outcome, vocab_dir)
    if e.measure == "logRR":
        if o["kind"] != "binary":
            raise ValueError(f"risk ratio for the continuous outcome {outcome}")
        return -e.effect if o["event"] == "unwanted" else e.effect
    if o["kind"] != "continuous":
        raise ValueError(f"{e.measure} for the yes/no outcome {outcome}")
    return e.effect if o["direction"] == "higher_better" else -e.effect
