"""v3/readiness.py: the warnings every shown v3 grade carries (docs/V3.md §13)."""
from __future__ import annotations

import copy
import unittest

from v3 import readiness as R

CLEAN = {
    "outcome": "lean_body_mass", "node": "adult_rt_female", "index": "doi:10.1/clean",
    "result": {"effect_type": "MD", "estimate": 1.0, "ci_low": 0.5, "ci_high": 1.5, "is_subgroup": False},
    "concordance": [{"review": "doi:10.1/other", "effect_type": "MD", "estimate": 1.2, "ci": [0.8, 1.6]}],
    "trials": {"not_incorporated": 0},
    "record": {"letter": "B", "label": None, "status": "complete",
               "certainty": {"level": "moderate", "changes": [], "not_assessed": []},
               "letter_if_unknowns_downgraded": None, "flags": []},
}


def codes(g, form=None):
    return [f["code"] for f in R.grade_flags(g, g["record"], form)]


class GradeFlags(unittest.TestCase):
    def g(self, **kw):
        g = copy.deepcopy(CLEAN)
        for k, v in kw.items():
            g[k] = v
        return g

    def test_a_clean_grade_has_no_flags(self):
        self.assertEqual(codes(self.g()), [])

    def test_incomplete_names_the_missing_parts_and_the_cautious_letter(self):
        g = self.g()
        g["record"].update(status="incomplete", letter_if_unknowns_downgraded="D")
        g["record"]["certainty"]["not_assessed"] = [["risk of bias", "per-trial RoB 2 not available"]]
        f = R.grade_flags(g, g["record"], None)
        self.assertEqual([x["code"] for x in f], ["incomplete"])
        self.assertIn("risk of bias", f[0]["text"])
        self.assertIn("at most D", f[0]["text"])
        self.assertEqual(f[0]["level"], "caution")
        g["record"]["letter_if_unknowns_downgraded"] = "?"
        f = R.grade_flags(g, g["record"], None)
        self.assertIn("too uncertain for a letter", f[0]["text"])
        self.assertNotIn("at most ?", f[0]["text"])

    def test_no_review_is_not_gradable_and_nothing_else(self):
        g = self.g(index=None, trials={"not_incorporated": 2, "direction": "mixed"})
        g["record"].update(letter="?", label="not_gradable", certainty=None)
        self.assertEqual(codes(g), ["not_gradable"])

    def test_an_excluded_form_says_why(self):
        g = self.g()
        g["record"].update(letter="?", label="no_evidence", certainty=None,
                           flags=["form rule (b): another molecule or prodrug, graded only on its own trials"])
        f = R.grade_flags(g, g["record"], None)
        self.assertEqual([x["code"] for x in f], ["excluded"])
        self.assertIn("form rule (b)", f[0]["text"])

    def test_form_not_in_vocab(self):
        self.assertEqual(codes(self.g(), {"product_rule": "unknown"}), ["form_not_in_vocab"])
        self.assertEqual(codes(self.g(), {"product_rule": "reference"}), [])

    def test_subgroup_newer_trials_and_human_review(self):
        g = self.g(result={**CLEAN["result"], "is_subgroup": True},
                   trials={"not_incorporated": 2, "direction": "mixed"})
        g["record"]["status"] = "human_review"
        self.assertEqual(codes(g), ["human_review", "subgroup_index", "newer_trials_not_incorporated"])

    def test_concordance_conflict_only_for_the_same_effect_type_without_overlap(self):
        far = {"review": "doi:10.1/far", "effect_type": "MD", "estimate": 3.0, "ci": [2.0, 4.0]}
        other_type = {**far, "effect_type": "SMD"}
        self.assertEqual(codes(self.g(concordance=[far])), ["concordance_conflict"])
        self.assertEqual(codes(self.g(concordance=[other_type])), [])
        touching = {**far, "ci": [1.5, 4.0]}
        self.assertEqual(codes(self.g(concordance=[touching])), [])

    def test_watch_items_match_review_outcome_and_node(self):
        g = self.g(index="doi:10.3389/fnut.2026.1800546", node="adult_rt_male")
        self.assertEqual(codes(g), ["watch.creatine_rt_lean_mass_subgroup"])
        self.assertEqual(codes(self.g(index="doi:10.3389/fnut.2026.1800546", node="older_rt")), [])
        self.assertEqual(codes(self.g(index="doi:10.3389/fnut.2026.1800546", outcome="muscle_strength",
                                      node="adult_rt_male")), [])

    def test_method_flags_say_draft_unsigned_and_no_safety(self):
        got = {f["code"] for f in R.METHOD_FLAGS}
        self.assertTrue({"method_draft", "ai_assessed", "safety_not_built", "dose_generic", "rob_partial"} <= got)
        self.assertTrue(all(f["level"] in R.LEVELS for f in R.METHOD_FLAGS))


if __name__ == "__main__":
    unittest.main()
