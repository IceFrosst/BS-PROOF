"""
Evidence method v3 (docs/V3.md). Deterministic. NO MODEL MAY ENTER THIS PACKAGE.

Clean room: v3 may import from v2 only the primitives listed in
`v3.primitives.ALLOWED_V2_MODULES` (each re-tested independently in
tests/test_v3_primitives.py). `pipeline.invariants` enforces that list.

Status: "draft" until milestone M5 (held-out validation) passes.
"""

STATUS = "draft"
