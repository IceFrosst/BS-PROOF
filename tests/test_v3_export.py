"""v3/export.py: the committed app export is fresh, schema-valid and keeps invariant 8
(docs/V3.md §13, docs/APP.md §4)."""
from __future__ import annotations

import json
import unittest
from pathlib import Path

import jsonschema

from v3 import export as X
from v3 import product

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = json.loads((ROOT / "schemas" / "v3_grades_export.json").read_text(encoding="utf-8"))


class Export(unittest.TestCase):
    def setUp(self):
        self.pins = X.live_pins()

    def test_every_pin_has_a_committed_fresh_export(self):
        # python -m v3.export --check: a committed export never goes stale against its pin.
        self.assertEqual(X.main(["--check"]), 0)

    def test_exports_are_schema_valid(self):
        for ing in self.pins:
            doc = json.loads((X.OUT_DIR / f"{ing}.json").read_text(encoding="utf-8"))
            jsonschema.validate(doc, SCHEMA)

    def test_every_app_form_is_exported(self):
        for ing in self.pins:
            doc = json.loads((X.OUT_DIR / f"{ing}.json").read_text(encoding="utf-8"))
            self.assertEqual(sorted(doc["forms"]), sorted(X.app_forms(ing)))

    def test_stored_inputs_reproduce_every_pinned_record(self):
        for ing, pin in self.pins.items():
            run = json.loads((ROOT / pin["run"]).read_text(encoding="utf-8"))
            for g in run["grades"]:
                if g.get("inputs"):
                    # The ruleset stamp follows today's signed rules; the pinned run carries the one
                    # it was graded under. A rule change that moves no pinned letter (2026-12-12,
                    # disputed_axis) changes only the stamp; anything else must still reproduce.
                    now = {k: v for k, v in product.regrade(g["inputs"]).items() if k != "ruleset"}
                    then = {k: v for k, v in g["record"].items() if k != "ruleset"}
                    self.assertEqual(now, then, (ing, g["outcome"], g["node"]))

    def test_a_letter_never_travels_without_its_parts(self):
        for ing in self.pins:
            doc = json.loads((X.OUT_DIR / f"{ing}.json").read_text(encoding="utf-8"))
            for fid, entry in doc["forms"].items():
                for outcome, recs in entry["outcomes"].items():
                    for r in recs:
                        where = (ing, fid, outcome, r["node"])
                        # A shown letter (complete) carries its parts; an incomplete grade shows
                        # "?" and may lack k or N the review does not report.
                        if r["letter"] in ("A", "B", "C", "D", "F") and r["status"] == "complete":
                            self.assertIsNotNone(r["estimate"], where)
                            self.assertIsNotNone(r["ci"], where)
                            self.assertGreater(r["k"], 0, where)
                            self.assertIsNotNone(r["certainty"]["level"], where)
                        if r["status"] == "incomplete":
                            self.assertIn("incomplete", [f["code"] for f in r["flags"]], where)
                            self.assertTrue(r["certainty"]["not_assessed"], where)
                        else:
                            self.assertIsNone(r["cautious_letter"], where)

    def test_method_flags_on_every_export(self):
        for ing in self.pins:
            doc = json.loads((X.OUT_DIR / f"{ing}.json").read_text(encoding="utf-8"))
            codes = {f["code"] for f in doc["method"]["flags"]}
            self.assertTrue({"method_draft", "ai_assessed", "safety_not_built"} <= codes)
            self.assertEqual(doc["method"]["display"]["mode"], "draft_with_flags")

    def test_the_render_is_deterministic(self):
        for ing, pin in self.pins.items():
            self.assertEqual(X.render(X.build(ing, pin)), X.render(X.build(ing, pin)))


if __name__ == "__main__":
    unittest.main()
