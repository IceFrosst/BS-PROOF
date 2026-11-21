"""v3 trial layer, deterministic half (v3/effects.py, v3/trials.py, grade_node's use of
them; docs/V3.md §4 step 5, milestone M4). Hand-entered inputs; no model, no network."""
import copy
import json
import tempfile
import math
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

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

    def test_arm_means_stand_in_for_a_missing_effect(self):
        r = {"effect": None, "mean_supplement": 103, "sd_supplement": 5.5, "n_supplement": 50,
             "mean_control": 100, "sd_control": 4.5, "n_control": 50, "trial": "B"}
        t = trials.row_trial(r, "MD")
        self.assertAlmostEqual(t.effect, 3.0)
        self.assertAlmostEqual(t.variance, 1.01)
        self.assertAlmostEqual(trials.row_trial(r, "MD", "control_minus_supplement").effect, -3.0)
        self.assertIsNone(trials.row_trial({**r, "sd_control": None}, "MD"))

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
        # trials.outcome_measure_preference (Handbook 10.5.2): an MD pool combines final values
        # and change scores; an SMD pool takes only the review's type (default final values)
        self.assertIsNotNone(trials.trial_effect(trial_rec(value_type="change"), "lean_body_mass", r)[0])
        smd = {**r, "effect_type": "SMD"}
        self.assertIn("SMD pool takes final", trials.trial_effect(trial_rec(value_type="change"), "lean_body_mass", smd)[1])
        self.assertIsNotNone(trials.trial_effect(trial_rec(value_type="change"), "lean_body_mass",
                                                 {**smd, "value_type": "change"})[0])
        self.assertIn("not stated", trials.trial_effect(trial_rec(value_type=None), "lean_body_mass", r)[1])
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


# ------------------------------------------------ stage 2: the review's per-trial rows

TABLE_TEXT = ("[TABLE] Table 2 Lean body mass, all trials\nStudy | MD [95% CI] | Weight (%)\n"
              "Smith 2019 | 0.48 [-0.02, 0.98] | 33.3\nJones 2020 | 0.68 [0.18, 1.18] | 33.3\n"
              "Lee 2021 | 0.88 [0.38, 1.38] | 33.3\n\n"
              "[TABLE] Table 3 Risk of bias (RoB 2)\nStudy | Overall\nSmith 2019 | Low\nJones 2020 | High\n"
              "Lee 2021 | Some concerns")
ROWS = [("Smith", 2019, 0.48, -0.02, 0.98, "low", "Smith 2019 | Low"),
        ("Jones", 2020, 0.68, 0.18, 1.18, "high", "Jones 2020 | High"),
        ("Lee", 2021, 0.88, 0.38, 1.38, "some_concerns", "Lee 2021 | Some concerns")]


def reader_rows():
    return [{"trial": f"{a} {y}", "year": y, "registry_id": None, "n_supplement": None, "n_control": None,
             "effect": e, "ci_low": lo, "ci_high": hi, "mean_supplement": None, "sd_supplement": None,
             "mean_control": None, "sd_control": None, "weight_percent": 33.3,
             "row_quote": f"{a} {y} | {e:.2f} [{lo:.2f}, {hi:.2f}] | 33.3", "rob_overall": rob, "rob_quote": rq}
            for a, y, e, lo, hi, rob, rq in ROWS]


class VerifyAndReconcileRows(unittest.TestCase):
    def test_a_printed_row_passes(self):
        for r in reader_rows():
            ok, notes = RV.verify_trial_row(r, TABLE_TEXT)
            self.assertIsNotNone(ok)
            self.assertEqual(notes, [])
            self.assertEqual(ok["rob_overall"], r["rob_overall"])

    def test_a_row_not_printed_or_with_a_wrong_number_is_refused(self):
        r = reader_rows()[0]
        self.assertIsNone(RV.verify_trial_row({**r, "row_quote": "Smith 2019 | 0.49"}, TABLE_TEXT)[0])
        self.assertIsNone(RV.verify_trial_row({**r, "ci_high": 0.99}, TABLE_TEXT)[0])

    def test_side_values_and_rob_not_backed_by_a_quote_become_unknown(self):
        r = reader_rows()[0]
        ok, notes = RV.verify_trial_row({**r, "weight_percent": 40.0}, TABLE_TEXT)
        self.assertIsNone(ok["weight_percent"])
        ok, _ = RV.verify_trial_row({**r, "rob_quote": "Jones 2020 | High"}, TABLE_TEXT)   # names another trial
        self.assertIsNone(ok["rob_overall"])
        ok, _ = RV.verify_trial_row({**r, "rob_quote": "Smith 2019 | High"}, TABLE_TEXT)   # not in the text
        self.assertIsNone(ok["rob_overall"])

    def test_two_readers(self):
        a, b = reader_rows(), reader_rows()
        kept, _ = RV.reconcile_trial_rows(a, b)
        self.assertEqual(len(kept), 3)
        b[0] = {**b[0], "effect": 0.47}
        b[1] = {**b[1], "rob_overall": "some_concerns"}
        kept, notes = RV.reconcile_trial_rows(a, b[:2] + b[2:])
        self.assertEqual([k["trial"] for k in kept], ["Jones 2020", "Lee 2021"])
        self.assertIsNone(kept[0]["rob_overall"])
        kept, _ = RV.reconcile_trial_rows(a, b[1:])          # Smith copied by one reader only
        self.assertNotIn("Smith 2019", [k["trial"] for k in kept])


class TablePhaseEndToEnd(unittest.TestCase):
    def setUp(self):
        from tests.test_v3_reviews import RunEndToEnd
        self.base = RunEndToEnd("test_full_run_writes_a_report_and_demo_does_not")
        self.base.setUp()

    def tearDown(self):
        self.base.tearDown()

    def stub(self, agent, payload):
        from tests.test_v3_reviews import FACTS
        if agent in ("V3F", "V3FR"):
            f = copy.deepcopy(FACTS)
            f["results"][0]["k"] = 3
            return f, {}
        if agent in ("V3P", "V3PR"):
            ids = [r["result_id"] for r in payload["results"] if r["estimate"] == 0.68]
            return {"results": [{"result_id": i, "table_found": True, "rows": reader_rows()} for i in ids]}, {}
        return self.base.stub_call(agent, payload)

    def test_the_index_reviews_table_gives_the_rob_weight_share(self):
        from tests.test_v3_reviews import TEXT
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.base.RECORD)]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT + "\n\n" + TABLE_TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-19"], call=self.stub), 0)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual((data["census"]["tables_read"], data["census"]["tables_used"]), (1, 1))
        used = [g for g in data["grades"] if (g.get("trials") or {}).get("table") == "used"]
        self.assertTrue(used)
        for g in used:
            self.assertEqual(g["trials"]["rob_source"], "weights")
            self.assertNotIn("risk of bias", [x[0] for x in g["record"]["certainty"]["not_assessed"]])
        summary = next(p for p in out.iterdir() if p.name.endswith("_summary.md")).read_text()
        self.assertIn("per-trial tables read: 1; used", summary)

    def test_a_failed_table_call_makes_the_run_partial(self):
        from tests.test_v3_reviews import TEXT
        from v3_extract import agents, retrieve, run
        out = Path(tempfile.mkdtemp())

        def failing(agent, payload):
            if agent == "V3PR":
                return None, {"error": "schema violation"}
            return self.stub(agent, payload)
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.base.RECORD)]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT + "\n\n" + TABLE_TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", lambda s: None):
            agents.FAILURES.clear()
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-19"], call=failing), 1)
            agents.FAILURES.clear()
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["status"], "partial")
        self.assertEqual(data["errors"][0]["kind"], "per-trial table call failed")
