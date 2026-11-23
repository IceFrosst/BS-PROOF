# v3 runs (evidence method v3, docs/V3.md)

Only the runs pinned for the app are committed (`vocab/v3/display.json` `live.<ingredient>`,
exported by `python -m v3.export` to `data/v3/grades/`). Other v3 runs stay local and untracked.
A run file is never overwritten; a newer pin adds a row.

| Run | Ingredient | Scoring model | Provider | Pinned | Notes |
|---|---|---|---|---|---|
| `20261123_035741_creatine` | creatine | evidence-v3 (draft), ruleset in the run | Claude (V3* agents) | 2026-11-23 | cache-only re-run of 20261123_013155 (V3PF v3.3) with grade inputs stored; complete: lean mass women A, memory D (2 nodes) |
| `20261123_053157_vitamin_d` | vitamin D | evidence-v3 (draft), ruleset in the run | Claude (V3* agents) | 2026-11-23 | cache-only re-run of 20261123_033746 with grade inputs stored and review texts pinned; terms fracture, mortality, respiratory infection, muscle strength |
