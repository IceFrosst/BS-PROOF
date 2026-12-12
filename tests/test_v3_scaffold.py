"""v3 scaffold (docs/V3.md, milestone M0): the clean-room import gate and the
vocabulary sign-off rules. Synthetic violations prove each check can fail; a
checker that returns [] because it broke would otherwise pass forever."""
import copy
import json
import tempfile
import unittest
from pathlib import Path

from pipeline import invariants
from v3 import vocab

ROOT = Path(__file__).resolve().parents[1]


def _tree(files: dict[str, str]) -> Path:
    root = Path(tempfile.mkdtemp())
    for rel, src in files.items():
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(src, encoding="utf-8")
    return root


DOOR_OK = ('ALLOWED_V2_MODULES: dict[str, str] = {"pipeline.meta_effects": "maths"}\n'
           "from pipeline.meta_effects import reml_tau2\n")


class CleanRoomGate(unittest.TestCase):
    def test_repo_is_clean(self):
        self.assertEqual(invariants.v3_import_problems(), [])

    def test_clean_synthetic_tree(self):
        root = _tree({"v3/primitives.py": DOOR_OK, "v3/grade.py": "from v3.primitives import reml_tau2\n"})
        self.assertEqual(invariants.v3_import_problems(root), [])

    def test_v2_import_outside_the_door_fails(self):
        for src in ("from pipeline.grade import TABLE\n",
                    "import pipeline.pool\n",
                    "from pipeline import eligibility\n",
                    "def f():\n    from pipeline.meta_effects import reml_tau2\n",
                    "import importlib\nimportlib.import_module('pipeline.pool')\n"):
            with self.subTest(src=src):
                root = _tree({"v3/primitives.py": DOOR_OK, "v3/grade.py": src})
                probs = invariants.v3_import_problems(root)
                self.assertTrue(any("v3/grade.py" in p for p in probs), probs)

    def test_unlisted_module_in_the_door_fails(self):
        root = _tree({"v3/primitives.py": DOOR_OK + "from pipeline.pool import ROUTE_RANK\n"})
        self.assertTrue(any("pipeline.pool" in p for p in invariants.v3_import_problems(root)))

    def test_stale_or_reasonless_allowlist_entry_fails(self):
        stale = 'ALLOWED_V2_MODULES: dict[str, str] = {"pipeline.dedup": "ids"}\n'
        self.assertTrue(any("stale" in p for p in invariants.v3_import_problems(_tree({"v3/primitives.py": stale}))))
        empty = ('ALLOWED_V2_MODULES: dict[str, str] = {"pipeline.dedup": ""}\n'
                 "from pipeline.dedup import dedup\n")
        self.assertTrue(any("no reason" in p for p in invariants.v3_import_problems(_tree({"v3/primitives.py": empty}))))

    def test_model_boundary_is_checked_in_v3(self):
        self.assertIn("v3", invariants.CHECKED_DIRS)


class VocabSignOff(unittest.TestCase):
    def test_repo_vocab_is_well_formed(self):
        self.assertEqual(vocab.problems(), [])

    def _write(self, mutate):
        d = Path(tempfile.mkdtemp())
        for name in vocab.FILES:
            data = vocab.load(name)
            mutate(name, data)
            (d / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")
        return d

    def test_unsigned_item_fails_closed(self):
        def unsign(name, data):
            if name == "rules":
                it = data["items"]["certainty.imprecision.ois_participants"]
                for f in ("signed_by", "signed_on", "signed_value"):
                    it.pop(f, None)
                it["status"] = "proposal"
        with self.assertRaises(vocab.UnsignedRule):
            vocab.require_signed("rules", "certainty.imprecision.ois_participants", self._write(unsign))
        with self.assertRaises(vocab.UnsignedRule):
            vocab.require_signed("rules", "no.such.item")

    def test_signed_item_is_returned_and_a_moved_value_is_caught(self):
        def sign(name, data):
            if name == "rules":
                it = data["items"]["certainty.imprecision.ois_participants"]
                it.update(status="signed", signed_by="founder", signed_on="2026-11-09",
                          signed_value=copy.deepcopy(it["value"]))
        d = self._write(sign)
        self.assertEqual(vocab.require_signed("rules", "certainty.imprecision.ois_participants", d), 400)
        self.assertEqual(vocab.problems(d), [])

        def sign_then_move(name, data):
            sign(name, data)
            if name == "rules":
                data["items"]["certainty.imprecision.ois_participants"]["value"] = 300
        d = self._write(sign_then_move)
        self.assertTrue(any("moved after signing" in p for p in vocab.problems(d)))
        with self.assertRaises(vocab.UnsignedRule):
            vocab.require_signed("rules", "certainty.imprecision.ois_participants", d)

    def test_format_violations_are_reported(self):
        def break_it(name, data):
            if name == "mids":
                data["items"]["muscle_strength"]["source"] = ""
                data["items"]["memory"]["status"] = "approved"
            if name == "rules":
                any_item = next(iter(data["items"].values()))
                any_item["status"] = "open"
                any_item.pop("note", None)
        probs = vocab.problems(self._write(break_it))
        self.assertTrue(any("empty source" in p for p in probs))
        self.assertTrue(any("open item without a note" in p for p in probs))
        self.assertTrue(any("'approved'" in p for p in probs))

    def test_matrix_covers_every_certainty_and_category(self):
        rules = vocab.load("rules")["items"]
        matrix = rules["matrix"]["value"]
        cats = set(rules["magnitude.order"]["value"])
        self.assertEqual(set(matrix), {"high", "moderate", "low", "very_low"})
        for row in matrix.values():
            self.assertEqual(set(row), cats)
            self.assertTrue(set(row.values()) <= {"A", "B", "C", "D", "F", "?"})

    def test_starter_nodes_use_only_declared_axis_values(self):
        items = vocab.load("nodes")["items"]
        axes = items["axes"]["value"]
        outcomes = vocab.load("outcomes")["items"]
        for ing, nodes in items["starter_nodes"]["value"].items():
            for n in nodes:
                for axis, val in n.items():
                    with self.subTest(node=n["id"], axis=axis):
                        if axis == "age":
                            lo, hi = val
                            self.assertTrue(isinstance(lo, int) and (hi is None or hi >= lo))
                        elif axis == "outcomes":
                            for o in val:
                                self.assertIn(ing, outcomes[o]["value"]["ingredients"])
                        elif axis in axes:
                            self.assertIn(val, axes[axis])
                        elif axis in ("condition_terms", "condition_not"):
                            # v3.nodes.same_condition (DECISIONS O4): lowercase words, on a disease node
                            self.assertEqual(n.get("health"), "condition")
                            self.assertTrue(val and all(isinstance(w, str) and w == w.lower() and w for w in val))
                        else:
                            self.assertIn(axis, ("id", "condition"))


if __name__ == "__main__":
    unittest.main()
