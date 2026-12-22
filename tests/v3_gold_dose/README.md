# Dose gold set (2026-12-21)

Hand-checked daily doses of the trials in the index reviews behind the live grades (pins in
`vocab/v3/display.json`), for testing the dose readers before they exist (`docs/DECISIONS.md`,
2026-12-21 dose rules; `vocab/v3/rules.json dose.*`). One file per review: each trial's dose cell
copied verbatim (`printed`; all 268 checked to occur in our pinned text of the review) and its
daily dose in the signed unit, entered by Claude from a draft parse read row by row. No model call.

## The 17 index reviews of the live grades

| Ingredient | Review | Status |
|---|---|---|
| creatine | doi:10.3389/fnut.2026.1800546 | gold, 37 trials |
| creatine | doi:10.1080/15502783.2025.2586523 | gold, 73 trials (cited by reference number) |
| creatine | doi:10.3389/fnut.2026.1919884 | gold, 12 trials |
| creatine | doi:10.3389/fnut.2024.1424972 | gold, 16 trials |
| creatine | doi:10.3390/nu18060909 | no doses printed (network meta-analysis; the table names interventions only) |
| vitamin D | doi:10.3389/fnut.2023.1163313 | gold, 13 trials (IU per week; whether taken weekly is not printed) |
| vitamin D | doi:10.1016/s2213-8587(24)00348-6 | gold, 19 trials; **partial**: our text holds 19 of its 43 trials |
| vitamin D | doi:10.1136/bmj-2025-088050, doi:10.1136/bmj.l4673 | summary tables only, no per-trial doses |
| vitamin D | doi:10.1007/s11606-024-08933-1, doi:10.3310/hta23020 | no table in our text |
| vitamin D | doi:10.1111/j.1532-5415.2011.03733.x | abstract only |
| vitamin C | doi:10.2174/2772432817666211230100723 | abstract only |
| omega-3 | doi:10.1016/j.eclinm.2021.100997 | gold, 38 trials; the column "Dose, g/day" does not say EPA + DHA or product (STRENGTH: product) |
| omega-3 | doi:10.1016/j.jacadv.2025.102149 | gold, 16 trials |
| omega-3 | doi:10.3389/fpsyt.2024.1368007 | gold, 6 trials |
| omega-3 | doi:10.3389/fnut.2022.985451 | an **umbrella** meta-analysis (10 meta-analyses, no trials): see docs/V3.md |

From 2026-12-22 omega-3 pins run `20261221_224503`: the umbrella review is no longer an index review;
doi:10.1016/j.clnesp.2025.01.022 (blood pressure, high triglycerides; abstract only) and
doi:10.3945/jn.111.148973 (triglycerides, healthy) are, and are not yet in this set.

## Cases the signed rules leave open (230 rows)

clear dose 145 · loading only 23 (one phase of 10-35 g/day for at most 10 days) · per kg body mass
16 (unknown under `dose.units`: no body mass in the review) · two dose arms 3 · basis not stated 39 ·
other unknown 4 (a range, an upper bound, "> 3 g", "on training days").
