"""v3 trial layer, deterministic half (v3/effects.py, v3/trials.py, grade_node's use of
them; docs/V3.md §4 step 5, milestone M4). Hand-entered inputs; no model, no network."""
import copy
import math
import unittest
from datetime import date

from tests.test_v3_reviews import OVERALL, SignedOutcomes
from v3 import effects, grade, rules, selection, trials
from v3 import reviews as RV


class Effects(unittest.TestCase):
    """Borenstein et al. 2009, Introduction to Meta-Analysis, worked examples (ch. 4-5)."""

    def test_mean_difference(self):
        e = effects.md(103, 5.5, 50, 100, 4.5, 50)
        self.assertAlmostEqual(e.effect, 3.0)
        self.assertAlmostEqual(e.variance, 1.01)          # 5.5^2/50 + 4.5^2/50

    def test_hedges_g(self):
        e = effects.smd(103, 5.5, 50, 100, 4.5, 50)
        self.assertAlmostEqual(e.effect, 0.5924, places=3)   # Borenstein: d 0.5970, J 0.9923, g 0.5924

    def test_log_risk_ratio(self):
        e = effects.log_rr(5, 100, 10, 100)
        self.assertAlmostEqual(math.exp(e.effect), 0.5)
        self.assertAlmostEqual(e.variance, 0.28)          # 1/5 - 1/100 + 1/10 - 1/100
        self.assertFalse(e.corrected)

    def test_zero_cell_correction_and_no_information(self):
        e = effects.log_rr(0, 50, 4, 50)
        self.assertTrue(e.corrected)
        self.assertAlmostEqual(e.effect, math.log((0.5 / 51) / (4.5 / 51)))
        self.assertIsNone(effects.log_rr(0, 50, 0, 50))   # Handbook 10.4.4.2: no information
        self.assertIsNone(effects.log_rr(50, 50, 40, 40))

    def test_bad_numbers_raise(self):
        with self.assertRaises(ValueError):
            effects.md(1, 1, 0, 1, 1, 10)
        with self.assertRaises(ValueError):
            effects.log_rr(11, 10, 1, 10)


def row(trial, effect, lo, hi, rob="low", pooled=0.68, n=(20, 20), **kw):
    return {"outcome_id": "lean_body_mass", "effect_type": "MD", "pooled_estimate": pooled,
            "trial": trial, "year": 2020, "effect": effect, "ci_low": lo, "ci_high": hi,
            "n_supplement": n[0], "n_control": n[1], "rob_overall": rob, **kw}


def table(robs=("low", "low", "high")):
    """Three trials whose REML pool is computed below, so the 'printed' estimate matches."""
    rows = [row("Smith", 0.5, 0.0, 1.0, robs[0]), row("Jones", 0.9, 0.3, 1.5, robs[1]),
            row("Lee", 0.6, -0.2, 1.4, robs[2])]
    ts = [trials.row_trial(r, "MD") for r in rows]
    est = selection.repool(ts).estimate
    for r in rows:
        r["pooled_estimate"] = round(est, 6)
    result = {**OVERALL, "estimate": round(est, 6), "k": 3, "n": 120,
              "rob_trials_high": None, "rob_trials_total": None}
    return result, rows


class TableAndRobShare(SignedOutcomes):
    def test_a_table_that_repools_to_the_review_is_used(self):
        result, rows = table()
        c = trials.check_table(result, trials.rows_for(result, rows))
        self.assertTrue(c.usable, c.reason)
        share, src = trials.rob_share(result, c)
        self.assertEqual(src, "weights")
        self.assertGreater(share, 0)
        self.assertLess(share, 0.5)

    def test_a_table_that_does_not_repool_is_refused(self):
        result, rows = table()
        result = {**result, "estimate": result["estimate"] + 0.3}
        for r in rows:
            r["pooled_estimate"] = result["estimate"]
        c = trials.check_table(result, trials.rows_for(result, rows))
        self.assertFalse(c.usable)
        self.assertIn("re-pools to", c.reason)

    def test_k_mismatch_and_missing_ci_refuse_the_table(self):
        result, rows = table()
        self.assertIn("k = 4", trials.check_table({**result, "k": 4}, rows).reason)
        rows[0]["ci_low"] = None
        self.assertIn("lacks", trials.check_table(result, rows).reason)

    def test_rows_of_another_analysis_are_not_used(self):
        result, rows = table()
        rows[0]["pooled_estimate"] = 9.9
        self.assertEqual(len(trials.rows_for(result, rows)), 2)

    def test_count_fallback_when_no_usable_table(self):
        result = {**OVERALL, "rob_trials_high": 6, "rob_trials_total": 11}
        self.assertEqual(trials.rob_share(result, None), (6 / 11, "count"))
        self.assertEqual(trials.rob_share({**OVERALL}, None), (None, None))

    def test_a_table_with_an_unknown_rob_falls_back_to_the_count(self):
        result, rows = table(robs=("low", None, "high"))
        c = trials.check_table(result, rows)
        self.assertTrue(c.usable)
        self.assertEqual(trials.rob_share({**result, "rob_trials_high": 1, "rob_trials_total": 3}, c),
                         (1 / 3, "count"))
        self.assertEqual(trials.rob_share(result, c), (None, None))


def trial_rec(tid="t1", m1=2.0, m2=0.5, sd=1.5, n=30, published="2024-01-01", rob="low", **kw):
    rec = {"id": tid, "outcome_id": "lean_body_mass", "published": published, "value_type": "final",
           "unit": "kg", "rob_overall": rob,
           "population": {"training": "resistance_training", "health": "healthy"},
           "supplement": {"mean": m1, "sd": sd, "n": n}, "control": {"mean": m2, "sd": sd, "n": n}}
    rec.update(kw)
    return rec


class NewerTrials(SignedOutcomes):
    NODE = {"id": "adults", "health": "healthy"}

    def review(self, result, rows=()):
        return RV.ReviewFacts("doi:10.1/r", "R", "full_text", "2022-05-31", 0, [result], [], list(rows))

    def test_window_and_table_identity(self):
        self.assertTrue(trials.newer({"published": "2023-01-01"}, "2022-05-31", set()))
        self.assertFalse(trials.newer({"published": "2021-01-01"}, "2022-05-31", set()))
        ids = trials.table_ids([{"trial": "Smith et al.", "year": 2020}, {"registry_id": "NCT1"}])
        self.assertFalse(trials.newer({"registry_id": "NCT1"}, None, ids))
        self.assertFalse(trials.newer({"author_year": "smith 2020"}, None, ids))
        self.assertTrue(trials.newer({"author_year": "lee 2021"}, None, ids))

    def test_trial_effect_reasons(self):
        r = {**OVERALL}
        self.assertIsNotNone(trials.trial_effect(trial_rec(), "lean_body_mass", r)[0])
        self.assertIn("change", trials.trial_effect(trial_rec(value_type="change"), "lean_body_mass", r)[1])
        self.assertIn("unit", trials.trial_effect(trial_rec(unit="lb"), "lean_body_mass", r)[1])
        bad = trial_rec(); bad["control"]["sd"] = None
        self.assertIn("SD", trials.trial_effect(bad, "lean_body_mass", r)[1])
        flip = trials.trial_effect(trial_rec(), "lean_body_mass", {**r, "convention": "control_minus_supplement"})[0]
        self.assertAlmostEqual(flip.effect, -1.5)

    def test_without_a_table_newer_trials_are_flagged_not_incorporated(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review({**OVERALL})],
                          date(2026, 11, 19), new_trials=[trial_rec(), trial_rec("t2", m1=1.0)])
        self.assertEqual(g.trials["newer_trials"], "not_incorporated")
        self.assertTrue(any("2 newer trial(s) not incorporated" in f and "direction +" in f
                            for f in g.record["flags"]))
        self.assertEqual(g.result["estimate"], OVERALL["estimate"])     # the review's estimate kept
        self.assertEqual(g.notes, [])

    def test_with_a_usable_table_newer_trials_are_repooled(self):
        result, rows = table()
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review(result, rows)],
                          date(2026, 11, 19), new_trials=[trial_rec()])
        self.assertEqual(g.trials["newer_trials"], "repooled")
        self.assertEqual(g.result["k"], 4)
        self.assertNotAlmostEqual(g.result["estimate"], result["estimate"])
        self.assertEqual(g.trials["rob_source"], "weights")

    def test_older_or_other_population_trials_are_ignored(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review({**OVERALL})],
                          date(2026, 11, 19),
                          new_trials=[trial_rec(published="2020-01-01"),
                                      trial_rec("t3", population={"health": "condition"})])
        self.assertEqual(g.trials["newer_trials"], "none")

    def test_no_trial_layer_keeps_the_note(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review({**OVERALL})], date(2026, 11, 19))
        self.assertTrue(any("not checked" in n for n in g.notes))

    def test_large_contradicting_trial_sends_the_node_to_human_review(self):
        big = trial_rec("BIG", m1=-1.0, m2=0.5, sd=1.0, n=700)          # N 1400 >= 0.5 x 1192
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review({**OVERALL})],
                          date(2026, 11, 19), new_trials=[big])
        self.assertEqual(g.trials["override"], ["BIG"])
        self.assertEqual(g.record["status"], rules.rule("override.status"))
        rec = grade.GradeRecord(**{**g.record, "ci_benefit_positive": None})
        self.assertFalse(grade.publishable(rec))
        small_risky = trial_rec("BIG", m1=-1.0, m2=0.5, sd=1.0, n=700, rob="some_concerns")
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review({**OVERALL})],
                          date(2026, 11, 19), new_trials=[small_risky])
        self.assertEqual(g.trials["override"], [])                       # only a low-RoB trial overrides


class CountShareInTheGrade(SignedOutcomes):
    def test_count_share_above_half_downgrades_and_says_so(self):
        node = {"id": "adults", "health": "healthy"}
        r = {**OVERALL, "rob_trials_high": 6, "rob_trials_total": 11, "i2_percent": 10}
        g = RV.grade_node("creatine", "lean_body_mass", node,
                          [RV.ReviewFacts("doi:10.1/r", "R", "full_text", "2022-05-31", 0, [r])], date(2026, 11, 19))
        ch = [c for c in g.record["certainty"]["changes"] if c[0] == "risk of bias"]
        self.assertEqual(ch[0][1], -1)
        self.assertIn("by count", ch[0][2])
        self.assertNotIn("risk of bias", [x[0] for x in g.record["certainty"]["not_assessed"]])
        r2 = {**r, "rob_trials_high": 5}
        g2 = RV.grade_node("creatine", "lean_body_mass", node,
                           [RV.ReviewFacts("doi:10.1/r", "R", "full_text", "2022-05-31", 0, [r2])], date(2026, 11, 19))
        self.assertFalse([c for c in g2.record["certainty"]["changes"] if c[0] == "risk of bias"])
