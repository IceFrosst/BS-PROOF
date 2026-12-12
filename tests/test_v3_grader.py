"""v3 grader (docs/V3.md §4 steps 4-8, milestone M2): every signed rule at its
boundary, plus fail-closed behaviour. The worked examples are in
tests/test_v3_goldens.py."""
import copy
import json
import math
import tempfile
import unittest
from datetime import date
from pathlib import Path

from v3 import certainty, grade, magnitude, nodes, rules, selection, vocab
from v3.certainty import Evidence
from v3.grade import GradeInput

SMD = magnitude.scale_for("memory", "smd")          # half 0.2, full 0.5
KG = magnitude.scale_for("lean_body_mass", "natural")  # half 0.5, full 1.0


class Magnitude(unittest.TestCase):
    def test_partition_first_match_wins(self):
        c = magnitude.category
        self.assertEqual(c(1.2, 0.1, 2.0, KG), "large")
        self.assertEqual(c(0.7, 0.6, 0.8, KG), "small")      # the ideal's overlap case: not null
        self.assertEqual(c(0.1, -0.2, 0.4, KG), "null")
        self.assertEqual(c(0.1, 0.05, 0.15, KG), "trivial")   # significant but tiny
        self.assertEqual(c(0.3, -0.2, 0.8, KG), "trivial")
        self.assertEqual(c(0.7, -0.1, 0.9, KG), "uncertain")
        self.assertEqual(c(0.3, -0.5, 1.1, KG), "uncertain")

    def test_boundaries_are_exact(self):
        c = magnitude.category
        self.assertEqual(c(1.0, 0.01, 1.5, KG), "large")      # estimate == M
        self.assertEqual(c(0.5, 0.01, 0.9, KG), "small")      # estimate == 0.5 M
        self.assertEqual(c(0.0, 0.0, 0.49, KG), "null")       # lower bound == 0 counts as holding 0
        self.assertEqual(c(0.0, -0.1, 0.5, KG), "trivial")    # upper == 0.5 M is not below it

    def test_smd_uses_the_table_cut_points(self):
        self.assertEqual((SMD.half, SMD.full), (0.2, 0.5))
        self.assertEqual(magnitude.category(0.29, 0.04, 0.53, SMD), "small")

    def test_ratio_scale_and_harm(self):
        r = magnitude.scale_for("x", "ratio")
        self.assertAlmostEqual(r.full, -math.log(0.75))
        est, lo, hi = magnitude.benefit_positive_ratio(1.40, 1.30, 1.50)
        self.assertTrue(magnitude.harm_flag(est, hi, r))
        est, lo, hi = magnitude.benefit_positive_ratio(1.10, 1.01, 1.20)
        self.assertFalse(magnitude.harm_flag(est, hi, r))

    def test_crossing_is_strict(self):
        self.assertTrue(magnitude.crosses_boundary(0.4, 0.6, KG))
        self.assertFalse(magnitude.crosses_boundary(0.5, 0.9, KG))
        self.assertFalse(magnitude.crosses_boundary(0.6, 0.95, KG))


def lvl(ev, crosses=False):
    return certainty.rate(ev, crosses).level


class Certainty(unittest.TestCase):
    def test_rct_starts_high_observational_low(self):
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0.1)), "high")
        self.assertEqual(lvl(Evidence(design="observational", k=5, total_n=1000, i2=0.1)), "low")

    def test_rob_needs_more_than_half_the_weight(self):
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0, rob_high_weight_share=0.5)), "high")
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0, rob_high_weight_share=0.51)), "moderate")

    def test_i2_used_from_3_trials_directions_from_2(self):
        self.assertEqual(lvl(Evidence(k=2, total_n=1000, i2=0.9, opposite_directions=False)), "high")
        self.assertEqual(lvl(Evidence(k=2, total_n=1000, opposite_directions=True)), "moderate")
        self.assertEqual(lvl(Evidence(k=3, total_n=1000, i2=0.9)), "moderate")

    def test_indirectness_capped_at_two(self):
        ev = Evidence(k=5, total_n=1000, i2=0, form_rule="rule_a", population_match="disjoint",
                      dose={"product": 2, "trial_min": 3})
        self.assertEqual(lvl(ev), "low")          # -3 capped to -2
        ev.dose = {"product": 1, "trial_min": 3}   # below half the minimum: Very low, outside the cap
        self.assertEqual(lvl(ev), "very_low")

    def test_inconsistency_i2_or_opposite_directions_once(self):
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0.60)), "high")
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0.61)), "moderate")
        self.assertEqual(lvl(Evidence(k=5, total_n=1000, i2=0.9, opposite_directions=True)), "moderate")

    def test_imprecision_takes_the_worse_never_the_sum(self):
        self.assertEqual(lvl(Evidence(k=5, total_n=300, i2=0), crosses=True), "moderate")
        self.assertEqual(lvl(Evidence(k=5, total_n=99, i2=0), crosses=True), "low")

    def test_single_trial_minus_two_only_below_400(self):
        self.assertEqual(lvl(Evidence(k=1, total_n=399)), "low")
        self.assertEqual(lvl(Evidence(k=1, total_n=21315)), "high")

    def test_adopted_grade_takes_only_indirectness(self):
        ev = Evidence(adopted_grade="high", k=3, total_n=50, i2=0.9, rob_high_weight_share=1.0, egger_p=0.001)
        self.assertEqual(lvl(ev, crosses=True), "high")
        ev.form_rule, ev.population_match = "rule_a", "disjoint"
        self.assertEqual(lvl(ev), "low")

    def test_dose_below_half_minimum_sets_very_low(self):
        r = certainty.rate(Evidence(k=5, total_n=1000, i2=0, dose={"product": 1, "trial_min": 3}), False)
        self.assertEqual(r.level, "very_low")
        r = certainty.rate(Evidence(k=5, total_n=1000, i2=0, dose={"product": 2, "trial_min": 3}), False)
        self.assertEqual(r.level, "moderate")

    def test_publication_and_funding_bias_not_stacked(self):
        fund = {"small_maker_funded_share": 0.8, "large_independent_trial": False}
        self.assertEqual(lvl(Evidence(k=12, total_n=1000, i2=0, egger_p=0.01, funding=fund)), "moderate")
        self.assertEqual(lvl(Evidence(k=9, total_n=1000, i2=0, egger_p=0.01)), "high")   # Egger needs k >= 10

    def test_observational_upgrade(self):
        self.assertEqual(lvl(Evidence(design="observational", k=5, total_n=1000, i2=0, observational_rr=0.4)), "moderate")
        self.assertEqual(lvl(Evidence(design="observational", k=5, total_n=1000, i2=0, observational_rr=0.6)), "low")

    def test_unknown_facts_make_the_grade_incomplete_and_unpublishable(self):
        r = grade.grade(GradeInput("lean_body_mass", "natural", 0.68, (0.26, 1.11),
                                   evidence=Evidence(k=35, total_n=1192)))
        self.assertEqual((r.letter, r.status), ("C", "incomplete"))
        self.assertEqual(r.letter_if_unknowns_downgraded, "?")   # Moderate, then RoB and inconsistency unknown: -2
        self.assertFalse(grade.publishable(r))
        full = grade.grade(GradeInput("lean_body_mass", "natural", 0.68, (0.26, 1.11),
                                      evidence=Evidence(k=35, total_n=1192, i2=0.2, rob_high_weight_share=0.1)))
        self.assertEqual((full.status, full.letter), ("complete", "C"))
        self.assertTrue(grade.publishable(full))

    def test_structural_gaps_are_notes_not_unknowns(self):
        r = certainty.rate(Evidence(k=1, total_n=1000, rob_high_weight_share=0.0), False)
        self.assertTrue(r.complete)
        self.assertTrue({d for d, _ in r.notes} >= {"inconsistency", "indirectness: dose"})

    def test_unknowns_are_listed_not_skipped(self):
        r = certainty.rate(Evidence(k=3), None)
        names = {d for d, _ in r.not_assessed}
        self.assertTrue({"risk of bias", "imprecision: CI", "imprecision: participants", "inconsistency"} <= names)


class Grading(unittest.TestCase):
    def test_rule_b_form_is_excluded_not_graded(self):
        r = grade.grade(GradeInput("lean_body_mass", "natural", 1.0, (0.5, 1.5),
                                   evidence=Evidence(k=4, total_n=500, i2=0, form_rule="rule_b")))
        self.assertEqual((r.letter, r.label), ("?", "no_evidence"))

    def test_no_data_and_pending_and_preclinical_labels(self):
        self.assertEqual(grade.grade(GradeInput("memory", "smd")).label, "no_evidence")
        self.assertEqual(grade.grade(GradeInput("memory", "smd", registered_without_results=True)).label,
                         "evidence_pending")
        self.assertEqual(grade.grade(GradeInput("memory", "smd", only_preclinical=True)).label,
                         "no_clinical_evidence")

    def test_lower_better_natural_outcome_is_flipped(self):
        r = grade.grade(GradeInput("blood_pressure_systolic", "natural", -6.0, (-8.0, -5.5),
                                   evidence=Evidence(k=5, total_n=1000, i2=0)))
        self.assertEqual((r.category, r.letter), ("large", "A"))

    def test_odds_ratio_without_control_risk_is_flagged(self):
        r = grade.grade(GradeInput("x", "ratio", 0.9, (0.8, 1.0), ratio_type="or",
                                   evidence=Evidence(k=5, total_n=1000, i2=0)))
        self.assertIn("odds ratio sized as printed (no control-arm risk)", r.flags)

    def test_unsigned_mid_refuses_unless_very_low(self):
        with self.assertRaises(vocab.UnsignedRule):
            grade.grade(GradeInput("sleep_onset", "natural", -17.0, (-27.0, -7.0),
                                   evidence=Evidence(k=5, total_n=1000, i2=0)))

    def test_record_carries_its_parts(self):
        r = grade.grade(GradeInput("lean_body_mass", "natural", 0.68, (0.26, 1.11),
                                   evidence=Evidence(k=35, total_n=1192)))
        d = r.as_dict()
        for key in ("letter", "category", "certainty", "estimate_benefit_positive", "ci_benefit_positive",
                    "k", "total_n", "ruleset"):
            self.assertIsNotNone(d[key], key)
        self.assertEqual(len(d["ruleset"]), 16)


class FailClosed(unittest.TestCase):
    def test_an_unsigned_rule_stops_grading(self):
        tmp = Path(tempfile.mkdtemp())
        for name in vocab.FILES:
            data = vocab.load(name)
            if name == "rules":
                it = data["items"]["matrix"]
                for f in ("signed_by", "signed_on", "signed_value"):
                    it.pop(f)
                it["status"] = "proposal"
            (tmp / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")
        rules.clear_cache()
        try:
            with self.assertRaises(vocab.UnsignedRule):
                grade.grade(GradeInput("lean_body_mass", "natural", 0.68, (0.26, 1.11),
                                       evidence=Evidence(k=35, total_n=1192)), vocab_dir=str(tmp))
        finally:
            rules.clear_cache()


class Nodes(unittest.TestCase):
    def test_match(self):
        node = {"sex": "female", "training": "resistance_training", "health": "healthy"}
        self.assertEqual(nodes.match({"sex": "female", "training": "resistance_training", "health": "healthy"}, node), "same")
        self.assertEqual(nodes.match({"sex": "mixed", "training": "resistance_training", "health": "healthy"}, node), "contains")
        self.assertEqual(nodes.match({"sex": "male", "health": "healthy"}, node), "disjoint")
        self.assertEqual(nodes.match({"health": "condition", "condition": "hypertension"}, node), "excluded")
        htn = {"health": "condition", "condition": "hypertension"}
        self.assertEqual(nodes.match({"health": "condition", "condition": "hypertension"}, htn), "same")
        self.assertEqual(nodes.match({"health": "condition", "condition": "ckd"}, htn), "excluded")
        # an exact condition still needs one agreed wording
        self.assertEqual(nodes.match({"health": "condition", "conditions": ["hypertension", "hypertensive adults"]}, htn), "excluded")

    def test_condition_by_words(self):
        # signed 2026-12-12 with magnesium's per-outcome nodes (nodes.json starter_nodes, DECISIONS O4)
        cramps = {"health": "condition", "condition_terms": ["cramp"], "condition_not": ["pregnan"]}
        self.assertEqual(nodes.match({"health": "condition", "condition": "Nocturnal leg cramps"}, cramps), "same")
        self.assertEqual(nodes.match({"health": "condition", "condition": "leg cramps in pregnancy"}, cramps), "excluded")
        self.assertEqual(nodes.match({"health": "condition", "condition": "insomnia"}, cramps), "excluded")
        # two readers' wordings: both must match, never one alone
        self.assertEqual(nodes.match({"health": "condition", "conditions": ["idiopathic leg cramps", "nocturnal cramps"]}, cramps), "same")
        self.assertEqual(nodes.match({"health": "condition", "conditions": ["leg cramps", "restless legs"]}, cramps), "excluded")
        self.assertEqual(nodes.match({"health": "condition"}, cramps), "excluded")      # condition not named
        self.assertEqual(nodes.match({"health": "healthy"}, cramps), "excluded")        # healthy for a disease node

    def test_direct_enough_and_unconfirmed_flag(self):
        self.assertFalse(nodes.direct_enough(1, False))
        self.assertTrue(nodes.direct_enough(2, False))
        self.assertTrue(nodes.unconfirmed_difference({"a": "D", "b": "F"}, interaction_tested=False))
        self.assertFalse(nodes.unconfirmed_difference({"a": "D", "b": "F"}, interaction_tested=True))


R = selection.Review


class Selection(unittest.TestCase):
    def test_gate_order_and_adoption(self):
        revs = [R("10.1/old-good", 0, "same", "2015-01-01", 30, grade="moderate"),
                R("10.1/new-one-flaw", 1, "same", "2024-01-01", 10, grade="high"),
                R("10.1/critically-low", 2, "same", "2025-01-01", 50, grade="high"),
                R("10.1/unassessed", None, "same", "2025-06-01", 60),
                R("10.1/contains", 0, "contains", "2025-06-01", 60)]
        s = selection.select(revs, date(2026, 11, 9))
        self.assertEqual(s.index.id, "10.1/new-one-flaw")       # same node beats contains; newer beats older
        self.assertFalse(s.adopt_grade)                           # one critical flaw: estimate yes, GRADE no
        self.assertEqual({i for i, _ in s.refused}, {"10.1/critically-low", "10.1/unassessed"})
        self.assertFalse(s.quality_unknown)

    def test_unassessed_review_only_as_a_fallback_never_adopted(self):
        s = selection.select([R("10.1/abstract-only", None, "same", "2024-01-01", 9, grade="high")], date(2026, 11, 9))
        self.assertEqual(s.index.id, "10.1/abstract-only")
        self.assertTrue(s.quality_unknown)
        self.assertFalse(s.adopt_grade)
        self.assertIsNone(s.age_label)

    def test_old_review_is_labelled_not_dropped(self):
        s = selection.select([R("10.1/x", 0, "same", "2015-01-01", 5, grade="low")], date(2026, 11, 9))
        self.assertTrue(s.adopt_grade)
        self.assertIn("older than 5", s.age_label)

    def test_no_eligible_review(self):
        s = selection.select([R("10.1/x", 3, "same", "2020-01-01", 5)], date(2026, 11, 9))
        self.assertIsNone(s.index)


class UpdateAndOverride(unittest.TestCase):
    def test_override_needs_low_rob_size_and_contradiction(self):
        t = selection.Trial("big", effect=0.0, variance=0.0004, n=12000, rob_overall="low")
        self.assertTrue(selection.override_needed(t, review_estimate=0.3, review_total_n=20000))
        self.assertFalse(selection.override_needed(t, review_estimate=0.3, review_total_n=30000))
        t.rob_overall = "some_concerns"
        self.assertFalse(selection.override_needed(t, review_estimate=0.3, review_total_n=20000))
        t.rob_overall = "low"
        self.assertFalse(selection.override_needed(t, review_estimate=0.02, review_total_n=20000))

    def test_repool_methods_by_k(self):
        T = selection.Trial
        self.assertEqual(selection.repool([T("a", 0.3, 0.04, 50)]).method, "single trial")
        self.assertIn("Wald", selection.repool([T("a", 0.3, 0.04, 50), T("b", 0.1, 0.05, 40)]).method)
        p = selection.repool([T("a", 0.30, 0.04, 50, "high"), T("b", 0.31, 0.05, 40, "low"),
                              T("c", 0.29, 0.03, 60, "low")])
        self.assertIn("Hartung-Knapp", p.method)
        self.assertGreater(p.rob_high_weight_share, 0)
        self.assertLess(p.rob_high_weight_share, 0.5)


if __name__ == "__main__":
    unittest.main()
