# RoB 2 gold set: the research behind it (2026-12-21)

The risk-of-bias entries of `tests/v3_gold/*.json` come from here (docs/V3.md §12, "RoB 2
gold, second pass"). Founder-run Claude deep research, prompts written by Claude Code:

| File | What |
|---|---|
| `PROMPT_1_published.md`, `answer_1.json` (+ its report) | published expert RoB judgements for each of the 27 results, copied with where they are printed |
| `PROMPT_3_heldout_{A,B}.md`, `answer_3_heldout_{A,B}.json` | the same RoB 2 assessment of 15 results from 14 trials NOT in the gold set (vitamin D 8, omega-3 7; parallel trials with full text from the runs), to score the reader prompt without tuning on it (2026-12-21) |
| `PROMPT_2_assess_batch{1,2,3}.md`, `answer_2_batch_{1,2,3}.json` (+ reports) | an independent RoB 2 assessment of each result: every signalling answer with a verbatim quote and its source |

How the gold was made from them: each result's signalling answers run through `v3.rob2`
(the default decision trees) give its domains and overall; a published RoB 2 judgement wins
where one exists (only D-Health falls, marked `contested` because the research disagrees for
the result graded). Each quote was checked against our text of the paper; every disagreement
with the first entry (kept as `first_entry`) was read against its quotes. The research is a
Claude model too, so it is not independent of the readers the way a human expert is; the
quotes make each answer checkable, and a human assessor remains the better gold.
