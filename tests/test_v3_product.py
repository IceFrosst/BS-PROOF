"""v3/product.py: a stored grade re-graded for the scanned product's form
(rules.json product.form_match; docs/V3.md §13)."""
from __future__ import annotations

import json
import unittest
from dataclasses import asdict
from datetime import date

from tests.test_v3_reviews import RT, SignedOutcomes
from v3 import product as P
from v3 import reviews as RV

NODE = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "age": [18, 54],
        "health": "healthy"}


class EffectiveRule(unittest.TestCase):
    def test_product_rule_comes_from_forms_json(self):
        self.assertEqual(P.product_rule("creatine", "creatine_monohydrate"), "reference")
        self.assertEqual(P.product_rule("creatine", "creatine_hcl"), "rule_b")
        self.assertEqual(P.product_rule("creatine", "creatine_citrate"), "unknown")   # not in v3 vocab
        self.assertEqual(P.product_rule("creatine", None), "unknown")
        self.assertEqual(P.product_rule("magnesium", "magnesium_oxide"), "own")

    def test_worse_of_product_and_evidence(self):
        d3, d2 = ["vitamin D3"], ["vitamin D2"]
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d3_cholecalciferol", "reference", d3), "reference")
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d2_ergocalciferol", "reference", d3), "rule_c")
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d3_cholecalciferol", "rule_c", d3 + d2), "rule_c")
        self.assertEqual(P.effective_rule("vitamin_d", "calcifediol", "reference", d3), "rule_b")
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d_unspecified", "reference", d3), "unknown")

    def test_evidence_of_the_products_own_form_only_has_no_penalty(self):
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d2_ergocalciferol", "rule_c", ["vitamin D2"]),
                         "reference")
        # mixed evidence keeps the worse rule even for a D2 product
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d2_ergocalciferol", "rule_c",
                                          ["vitamin D2", "vitamin D3"]), "rule_c")

    def test_unstated_evidence_forms_stay_unknown(self):
        self.assertEqual(P.effective_rule("vitamin_d", "vitamin_d3_cholecalciferol", "unknown", []), "unknown")


class ForProduct(SignedOutcomes):
    def stored(self):
        rv = RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0, [dict(RT)])
        g = RV.grade_node("creatine", "lean_body_mass", NODE, [rv], date(2026, 11, 23))
        return json.loads(json.dumps(asdict(g)))     # as a run JSON stores it

    def test_stored_inputs_reproduce_the_record(self):
        g = self.stored()
        self.assertIsNotNone(g["inputs"])
        self.assertEqual(P.regrade(g["inputs"]), g["record"])

    def test_reference_product_gets_the_stored_record(self):
        g = self.stored()
        out = P.for_product("creatine", g, "creatine_monohydrate")
        self.assertEqual(out["record"], g["record"])
        self.assertEqual(out["form"]["effective_rule"], "reference")

    def test_rule_b_product_is_excluded(self):
        out = P.for_product("creatine", self.stored(), "creatine_hcl")
        self.assertIsNone(out["record"]["certainty"])
        self.assertEqual(out["record"]["label"], "no_evidence")
        self.assertTrue(any("form rule (b)" in f for f in out["record"]["flags"]))

    def test_form_not_in_vocab_makes_the_grade_incomplete(self):
        out = P.for_product("creatine", self.stored(), "creatine_citrate")
        self.assertEqual(out["record"]["status"], "incomplete")
        self.assertIn("indirectness: form", [x[0] for x in out["record"]["certainty"]["not_assessed"]])

    def test_rule_c_lowers_certainty_one_level(self):
        g = self.stored()
        base = g["record"]["certainty"]["level"]
        rec = P.regrade(g["inputs"], "rule_c")
        self.assertIn("indirectness: form", [c[0] for c in rec["certainty"]["changes"]])
        self.assertNotEqual(rec["certainty"]["level"], base)


if __name__ == "__main__":
    unittest.main()
