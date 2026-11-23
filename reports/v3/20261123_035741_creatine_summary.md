# v3 run 20261123_035741: creatine

Evidence method v3 (`docs/V3.md`), status **draft**; ruleset `cfb7246d4d527205`.

- Reviews found: 106; screened in: 36 (screeners disagreed on 20); read: 36 (full text 26, abstract only 10)
- Results kept (both readers, quotes verified): 300; refused: 40
- Index reviews' per-trial tables read: 5; used (re-pooled to the review's estimate): 2; RoB 2 read for the weight bound: 0 trial(s), 0 result(s) decided
- Newer trials (after the index reviews' search dates): found 30; screened in 19; read 19; with a result both readers copied 4

| Outcome | Node | Letter | Status | Certainty | Category | Estimate [CI] | k | N | RoB from | Newer trials | Index review |
|---|---|---|---|---|---|---|--:|--:|---|---|---|
| lean_body_mass | adult_rt_male | **A**  | incomplete | moderate | large | +3.390 [+1.770, +5.020] | 12 | 228 |  | none | doi:10.3389/fnut.2026.1800546 |
| lean_body_mass | adult_rt_female | **A**  | complete | high | large | +1.390 [+1.070, +1.700] | 44 |  | count | none | doi:10.1080/15502783.2025.2586523 |
| lean_body_mass | adult_no_rt | **D**  | incomplete | low | trivial | -0.540 [-1.750, +0.680] | 4 | 65 |  | none | doi:10.3389/fnut.2026.1800546 |
| lean_body_mass | older_rt | **?**  | incomplete | moderate | uncertain | +0.350 [-0.090, +0.780] | 6 |  | weights | none | doi:10.3389/fnut.2026.1919884 |
| muscle_strength | adult_rt_male | **D**  | incomplete | low | small | +0.460 [+0.290, +0.630] | 11 |  | review_grade | none | doi:10.3390/nu18060909 |
| muscle_strength | adult_rt_female | **D**  | incomplete | low | small | +0.460 [+0.290, +0.630] | 11 |  | review_grade | none | doi:10.3390/nu18060909 |
| muscle_strength | adult_no_rt | **D**  | incomplete | low | small | +0.460 [+0.290, +0.630] | 11 |  | review_grade | none | doi:10.3390/nu18060909 |
| muscle_strength | older_rt | **D**  | incomplete | low | small | +0.310 [+0.180, +0.450] | 11 |  | count | none | doi:10.3389/fnut.2026.1919884 |
| muscle_power | adult_rt_male | **?** not_gradable | complete |  |  |  | 0 |  |  |  |  |
| muscle_power | adult_rt_female | **?** not_gradable | complete |  |  |  | 0 |  |  |  |  |
| muscle_power | adult_no_rt | **?** not_gradable | complete |  |  |  | 0 |  |  |  |  |
| muscle_power | older_rt | **?** not_gradable | complete |  |  |  | 0 |  |  |  |  |
| memory | adult_cognition | **D**  | complete | low | small | +0.310 [+0.180, +0.440] | 12 | 1000 | weight_bound | none | doi:10.3389/fnut.2024.1424972 |
| memory | older_cognition | **D**  | complete | low | small | +0.310 [+0.180, +0.440] | 12 | 1000 | weight_bound | none | doi:10.3389/fnut.2024.1424972 |

Population assumed, not stated (counted as direct, founder 2026-11-10):
- lean_body_mass / adult_rt_female: the review does not state sex, health, age; assumed to include this group (nodes.json unknown_axis)

RoB from: `weights` = the review's per-trial RoB weighted by the re-pooled table; `count` = the review's count of high-risk trials (no per-trial weights printed; rules.json certainty.rob.count_share_fallback); `weight_bound` = the heaviest trials' RoB known (the review's or v3's RoB 2), the rest cannot change the answer (certainty.rob.weight_bound); `review_grade` = the review's own GRADE risk-of-bias call (certainty.rob.review_grade_fallback); blank = not available (the grade is incomplete).

Newer trials: `+k re-pooled` = k trials added to the review's own per-trial table; `k not incorporated (dir)` = no usable table, the trials' direction (+ benefit, - harm, mixed); `k unusable` = found but no effect on the review's scale (reasons in the JSON); `OVERRIDE` = a large low-risk trial contradicts the review (status human_review).

Estimates are on the benefit-positive scale of each record (natural units, SMD, or log ratio).
Every grade is `incomplete` until its unassessed domains are read; incomplete grades are never published.
