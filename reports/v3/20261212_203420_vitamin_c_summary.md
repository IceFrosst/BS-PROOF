# v3 run 20261212_203420: vitamin_c

Evidence method v3 (`docs/V3.md`), status **draft**; ruleset `772991a8880b1781`.

- Reviews found: 10 (+3 retracted or retraction notices, not read); screened in: 4 (screeners disagreed on 3); read: 4 (full text 3, abstract only 1)
- Results kept (both readers, quotes verified): 7; refused: 10
- Index reviews' per-trial tables read: 0; used (re-pooled to the review's estimate): 0; RoB 2 read for the weight bound: 0 trial(s), 0 result(s) decided
- Newer trials (after the index reviews' search dates): found 0; screened in 0; read 0; with a result both readers copied 0

| Outcome | Node | Letter | Status | Certainty | Category | Estimate [CI] | k | N | RoB from | Newer trials | Index review |
|---|---|---|---|---|---|---|--:|--:|---|---|---|
| common_cold_incidence | adult_general | **F**  | incomplete | high | null | +0.062 [-0.010, +0.139] | None |  |  | none | doi:10.2174/2772432817666211230100723 |
| common_cold_incidence | child_general | **F**  | incomplete | high | null | +0.062 [-0.010, +0.139] | None |  |  | none | doi:10.2174/2772432817666211230100723 |
| common_cold_duration | adult_general | **C**  | incomplete | moderate | small | +0.360 [+0.090, +0.620] | None |  |  | none | doi:10.2174/2772432817666211230100723 |
| common_cold_duration | child_general | **C**  | incomplete | moderate | small | +0.360 [+0.090, +0.620] | None |  |  | none | doi:10.2174/2772432817666211230100723 |

Population assumed, not stated (counted as direct, founder 2026-11-10):
- common_cold_incidence / adult_general: the review does not state health, age; assumed to include this group (nodes.json unknown_axis)
- common_cold_incidence / child_general: the review does not state health, age; assumed to include this group (nodes.json unknown_axis)
- common_cold_duration / adult_general: the review does not state health, age; assumed to include this group (nodes.json unknown_axis)
- common_cold_duration / child_general: the review does not state health, age; assumed to include this group (nodes.json unknown_axis)

RoB from: `weights` = the review's per-trial RoB weighted by the re-pooled table; `count` = the review's count of high-risk trials (no per-trial weights printed; rules.json certainty.rob.count_share_fallback); `weight_bound` = the heaviest trials' RoB known (the review's or v3's RoB 2), the rest cannot change the answer (certainty.rob.weight_bound); `review_grade` = the review's own GRADE risk-of-bias call (certainty.rob.review_grade_fallback); blank = not available (the grade is incomplete).

Newer trials: `+k re-pooled` = k trials added to the review's own per-trial table; `k not incorporated (dir)` = no usable table, the trials' direction (+ benefit, - harm, mixed); `k unusable` = found but no effect on the review's scale (reasons in the JSON); `OVERRIDE` = a large low-risk trial contradicts the review (status human_review).

Estimates are on the benefit-positive scale of each record (natural units, SMD, or log ratio).
Every grade is `incomplete` until its unassessed domains are read; incomplete grades are never published.
