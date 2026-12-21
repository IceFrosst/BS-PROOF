"""The hand-checked gold set (tests/v3_gold/, docs/V3.md §12) stays well formed, and the
scorer (scripts/v3_gold_score.py) compares numbers the way its docstring says."""
import glob
import json
import sys
import unittest
from pathlib import Path

from v3 import rob2

ROOT = Path(__file__).resolve().parent.parent
GOLD = sorted(glob.glob(str(ROOT / "tests" / "v3_gold" / "*.json")))


class GoldFiles(unittest.TestCase):
    def test_twenty_files_each_checked_by_hand(self):
        self.assertGreaterEqual(len(GOLD), 20)
        for f in GOLD:
            g = json.loads(Path(f).read_text())
            with self.subTest(f=Path(f).name):
                self.assertTrue(g["id"].startswith("doi:"))
                self.assertIn("by hand", g["checked"])
                self.assertIn(g["ingredient"], ("creatine", "vitamin_d"))
                if not g["eligible"]:
                    self.assertEqual((g["results"], g["rob"]), ([], []))
                for r in g["results"]:
                    self.assertIn(r["value_type"], ("final", "change"))
                    self.assertTrue(r["where"])
                    for side in ("supplement", "control"):
                        self.assertTrue(set(r[side]) <= {"mean", "sd", "se", "n", "events"})
                for x in g["rob"]:
                    self.assertIn(x["overall"], ("low", "some_concerns", "high"))
                    # A first hand entry gives its reason; a quoted assessment (2026-12-21) its
                    # source, its five domains and the entry it replaced.
                    self.assertTrue(x.get("why") or x.get("source"))
                    if "domains" in x and "domains_from" not in x:
                        self.assertEqual(sorted(x["domains"]), ["1", "2", "3", "4", "5"])
                        self.assertEqual(rob2.overall({int(k): v for k, v in x["domains"].items()}), x["overall"])


class Scoring(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, str(ROOT / "scripts"))
        import v3_gold_score
        self.S = v3_gold_score

    def gold(self):
        return [{"outcome_id": "muscle_strength", "measure": "grip", "value_type": "final",
                 "supplement": {"mean": 20.9, "sd": 5.1, "n": 201, "events": None},
                 "control": {"mean": 20.6, "sd": 5.2, "n": 188, "events": None}}]

    def test_exact_match_and_one_misread(self):
        r = {"outcome_id": "muscle_strength", "value_type": "final",
             "supplement": {"mean": 20.9, "sd": 5.1, "se": None, "n": 201, "events": None},
             "control": {"mean": 20.6, "sd": 5.2, "se": None, "n": 188, "events": None}}
        self.assertEqual(self.S.score_result(r, self.gold())[:2], (6, 6))
        r["control"]["sd"] = 5.3
        eq, cmp, _, diff = self.S.score_result(r, self.gold())
        self.assertEqual((eq, cmp), (5, 6))
        self.assertEqual(diff, [(("control", "sd"), 5.3, 5.2)])

    def test_a_result_with_no_gold_measure_is_all_wrong(self):
        r = {"outcome_id": "falls", "value_type": "final",
             "supplement": {"events": 3, "n": 60}, "control": {"events": 2, "n": 57}}
        self.assertEqual(self.S.score_result(r, self.gold())[:2], (0, 4))

    def test_a_printed_se_is_scored_against_the_reconciled_sd(self):
        g = [{"outcome_id": "muscle_strength", "measure": "% change", "value_type": "change",
              "supplement": {"mean": 6.3, "sd": None, "se": 2.8, "n": 7, "events": None},
              "control": {"mean": 8.9, "sd": None, "se": 2.9, "n": 10, "events": None}}]
        rec = {"outcome_id": "muscle_strength", "value_type": "change",
               "supplement": {"mean": 6.3, "sd": 2.8 * 7 ** 0.5, "n": 7, "events": None},
               "control": {"mean": 8.9, "sd": 2.9 * 10 ** 0.5, "n": 10, "events": None}}
        eq, cmp, _, _ = self.S.score_result(rec, g, reconciled=True)
        self.assertEqual(eq, cmp)


if __name__ == "__main__":
    unittest.main()
