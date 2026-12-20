# Reports

```
v3/         one immutable pair of files per evidence run
v3/INDEX.md table of runs
```

Each run (`python -m v3_extract.run <ingredient>`) writes `v3/<run>_<ingredient>.json` (every
review read, every kept and refused result, every grade with its inputs and ruleset stamp)
and `v3/<run>_<ingredient>_summary.md` (the grade table). Never edit or overwrite a run in
place; generate a new one.

Runs stay local until committed. A run the app is pinned to (`vocab/v3/display.json`) is
committed with its pin, because `python -m v3.export --check` rebuilds the app's grades from
it.

The v2 runs (`runs/`, `INDEX.md`) were removed with v2 on 2026-12-20 (tag
`pre-cleanup-2026-12-20`); v14's earlier (tag `v14-final`).
