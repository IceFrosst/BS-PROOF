"""Expected v3 grades (docs/V3.md §5 item 3, milestone M1), written BEFORE the grader.

tests/v3_goldens/examples.json holds the ideal method's worked examples, each
number re-read in its primary source, with the letter the signed rules give.
Until milestone M2 builds `v3.grade`, the grade checks skip; the file's format,
sources and the arithmetic the letters rely on are checked now.
"""
import importlib.util
import json
import math
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GOLDENS = json.loads((ROOT / "tests" / "v3_goldens" / "examples.json").read_text(encoding="utf-8"))
EXAMPLES = GOLDENS["examples"]
LETTERS = {"A", "B", "C", "D", "F", "?"}
GRADER_BUILT = importlib.util.find_spec("v3.grade") is not None


def or_to_rr(odds_ratio: float, acr: float) -> float:
    """vocab/v3/rules.json measures.or_to_rr."""
    return odds_ratio / (1 - acr * (1 - odds_ratio))


class GoldenFile(unittest.TestCase):
    def test_every_example_is_sourced_and_well_formed(self):
        ids = set()
        for e in EXAMPLES:
            with self.subTest(e["id"]):
                self.assertNotIn(e["id"], ids)
                ids.add(e["id"])
                src = e["source"]
                self.assertTrue(src["pmid"] or src["doi"], "a golden needs a PMID or DOI")
                self.assertTrue(src["quote"].strip(), "the number must be quoted from the source")
                self.assertTrue(src["pmcid"] is None or src["pmcid"].startswith("PMC"), "pmcid field holds a PMC id")
                self.assertIn(e["status"], ("firm", "conditional", "pending"))
                self.assertIn(e["ideal_letter"], LETTERS)
                if e["status"] == "pending":
                    self.assertIsNone(e["v3_letter"])
                else:
                    self.assertIn(e["v3_letter"], LETTERS)
                if e["status"] != "firm":
                    self.assertTrue(e["conditions"], "a non-firm golden says what it assumes")
                if e["v3_letter"] != e["ideal_letter"]:
                    self.assertTrue(e.get("discrepancy") or e["status"] == "pending",
                                    "a letter that differs from the ideal says why")
                self.assertTrue(e["reasoning"].strip())

    def test_quoted_numbers_appear_in_the_quote(self):
        # The data block must not drift from the quoted text it came from.
        for e in EXAMPLES:
            d, q = e["data"], e["source"]["quote"].replace("−", "-").replace("·", ".")
            for key in ("estimate", "rr", "hr", "or"):
                if d.get(key) is not None:
                    with self.subTest(e["id"], field=key):
                        self.assertIn(f"{abs(d[key]):g}".rstrip("0").rstrip("."), q)


class Arithmetic(unittest.TestCase):
    def test_or_to_rr_reproduces_the_cochrane_handbook_example(self):
        # Cochrane Handbook ch. 15.4.4.3: OR 0.73, ACR 0.3 -> 62 fewer per 1000.
        rr = or_to_rr(0.73, 0.3)
        self.assertEqual(round(0.3 * (1 - rr) * 1000), 62)

    def test_vitd_ari_conversion_used_in_the_golden(self):
        acr = 15117 / 30497
        self.assertAlmostEqual(or_to_rr(0.94, acr), 0.969, places=3)
        self.assertAlmostEqual(or_to_rr(0.88, acr), 0.936, places=3)
        self.assertAlmostEqual(or_to_rr(1.00, acr), 1.0, places=12)

    def test_ratio_mid_half_threshold(self):
        # rules.json magnitude.rules ratio_scale: M = -ln(0.75); 0.5 M = 0.144.
        m = -math.log(0.75)
        self.assertAlmostEqual(m / 2, 0.144, places=3)
        # mg_cramps: CI upper (benefit-positive) -ln(0.84) = 0.174 >= 0.5 M -> not null.
        self.assertGreater(-math.log(0.84), m / 2)


@unittest.skipUnless(GRADER_BUILT, "M2: v3.grade not built yet")
class ExpectedLetters(unittest.TestCase):
    def test_every_graded_golden(self):
        """Firm goldens, and conditional ones under the assumptions they list."""
        from v3 import grade
        for e in EXAMPLES:
            if e["status"] == "pending":
                continue
            with self.subTest(e["id"]):
                self.assertIn("grader_input", e)
                self.assertEqual(grade.letter_for_golden(e), e["v3_letter"])


if __name__ == "__main__":
    unittest.main()
