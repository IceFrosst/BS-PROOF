"""
Evidence method v3, model side (docs/V3.md §11): retrieval of reviews and the
review agents (V3S/V3SR screening, V3F/V3FR facts, V3A AMSTAR 2). The only door
to a model is bsproof/claude_adapter.py, injected as `call`; v2 code only via
v3/primitives.py (pipeline.invariants enforces both). Every judgement is in v3/.
"""
