"""BS-PROOF extraction layer: the Claude adapter and usage-limit detection.

Everything here MAY call a model (through `claude_adapter`, the only model
boundary on the Python side -- CLAUDE.md invariant 1). `pipeline/` and
`sources/` may never import from this package; `python3 -m pipeline.invariants`
enforces that. The entry point is `python -m v3_extract.run`.
"""
