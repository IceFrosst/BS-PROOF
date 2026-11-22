"""M4: per-trial rows from the index review's forest plots and RoB figure (V3PF + V3PFR),
the printed-weight table check, and the review's own GRADE risk-of-bias fallback
(founder 2026-11-20). Hand-entered inputs; no network, no model."""
import copy
import json
import math
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

from tests.test_v3_reviews import RunEndToEnd, SignedOutcomes
from tests.test_v3_trials import ROWS
from v3 import figure_read as FR
from v3 import reviews as RV
from v3 import trials as T

RESULT = {"outcome_id": "lean_body_mass", "effect_type": "MD", "estimate": 0.68, "ci_low": 0.26,
          "ci_high": 1.11, "k": 3, "convention": "supplement_minus_control"}


def fig_rows():
    return [{"trial": f"{a} {y}", "year": y, "n_supplement": 20, "n_control": 20, "events_supplement": None,
             "events_control": None, "mean_supplement": None, "sd_supplement": None, "mean_control": None,
             "sd_control": None, "effect": e, "ci_low": lo, "ci_high": hi, "weight_percent": 33.3,
             "not_estimable": False} for a, y, e, lo, hi, _, _ in ROWS]


def fig_entry(rid=0, total=(0.68, 0.26, 1.11), rows=None):
    return {"result_id": rid, "figure_index": 1, "panel": None, "total_estimate": total[0],
            "total_ci_low": total[1], "total_ci_high": total[2], "method_label": "IV, Random, 95% CI",
            "rows": fig_rows() if rows is None else rows}


ROB_FIG = {"figure_index": 0, "tool": "rob2", "has_overall": True,
           "trials": [{"trial": f"{a} et al. ({y})", "year": y, "overall": rob} for a, y, _, _, _, rob, _ in ROWS]}


class Printed(unittest.TestCase):
    def test_two_printings_agree_at_the_coarser_precision(self):
        self.assertTrue(FR.same_printed(0.31, 0.310))
        self.assertTrue(FR.same_printed(3.4, 3.39))
        self.assertFalse(FR.same_printed(0.31, 0.32))
        self.assertFalse(FR.same_printed(-0.03, 0.03))
        self.assertFalse(FR.same_printed(None, 0.3))

    def test_the_figure_total_must_be_the_result(self):
        self.assertTrue(FR.total_matches(fig_entry(), RESULT))
        self.assertFalse(FR.total_matches(fig_entry(total=(0.68, 0.26, 1.12)), RESULT))


class FigureRows(unittest.TestCase):
    def rob(self):
        return FR.reconcile_rob(ROB_FIG, copy.deepcopy(ROB_FIG))[0]

    def test_agreeing_readers_give_rows_with_their_rob(self):
        rows, notes = FR.figure_rows(RESULT, fig_entry(), fig_entry(), self.rob())
        self.assertEqual([r["rob_overall"] for r in rows], ["low", "high", "some_concerns"])
        self.assertEqual({r["source"] for r in rows}, {"figure"})
        check = T.check_table(RESULT, rows)
        self.assertTrue(check.usable, check.reason)
        share, src = T.rob_share(RESULT, check)
        self.assertAlmostEqual(share, 1 / 3)
        self.assertEqual(src, "weights")

    def test_one_differing_number_or_line_drops_the_table(self):
        other = fig_rows()
        other[1]["ci_high"] = 1.19
        rows, notes = FR.figure_rows(RESULT, fig_entry(), fig_entry(rows=other), {})
        self.assertEqual(rows, [])
        self.assertIn("ci_high", notes[0])
        rows, notes = FR.figure_rows(RESULT, fig_entry(), fig_entry(rows=fig_rows()[:2]), {})
        self.assertEqual(rows, [])

    def test_a_subtotal_of_another_analysis_is_refused(self):
        rows, notes = FR.figure_rows(RESULT, fig_entry(total=(0.31, 0.18, 0.44)), fig_entry(), {})
        self.assertEqual(rows, [])
        self.assertIn("is not the result's", notes[0])

    def test_an_arm_mean_beside_a_printed_effect_becomes_unknown_not_a_refusal(self):
        a, b = fig_rows(), fig_rows()
        for r in a + b:
            r.update(mean_supplement=9.0, sd_supplement=1.2)
        b[1]["mean_supplement"] = 9.1                     # misread; the line's effect and CI agree
        rows, notes = FR.figure_rows(RESULT, fig_entry(rows=a), fig_entry(rows=b), {})
        self.assertEqual(len(rows), 3)
        self.assertIsNone(rows[1]["mean_supplement"])
        self.assertEqual(rows[1]["sd_supplement"], 1.2)
        # a line with no effect is pooled from its arm numbers: those must agree
        a, b = copy.deepcopy(a), copy.deepcopy(b)
        for r in a + b:
            r.update(effect=None, ci_low=None, ci_high=None)
        self.assertEqual(FR.figure_rows(RESULT, fig_entry(rows=a), fig_entry(rows=b), {})[0], [])

    def test_a_differing_weight_becomes_unknown_not_a_refusal(self):
        other = fig_rows()
        other[0]["weight_percent"] = 33.4
        rows, notes = FR.figure_rows(RESULT, fig_entry(), fig_entry(rows=other), {})
        self.assertEqual(len(rows), 3)
        self.assertIsNone(rows[0]["weight_percent"])

    def test_rob_needs_an_overall_judgement_both_readers_see(self):
        no_overall = {**ROB_FIG, "has_overall": False}
        self.assertEqual(FR.reconcile_rob(ROB_FIG, no_overall)[0], {})
        other = copy.deepcopy(ROB_FIG)
        other["trials"][1]["overall"] = "some_concerns"
        rob, notes = FR.reconcile_rob(ROB_FIG, other)
        self.assertNotIn(("jones", 2020, ""), rob)
        self.assertTrue(notes)

    def test_rob_matches_by_author_year_and_letter(self):
        rob = {("alves", 2013, "a"): "low", ("alves", 2013, "b"): "high", ("pires", 2020, ""): "some_concerns"}
        rows = FR.attach_rob([{"trial": "Alves 2013a (Delay Recall)", "year": 2013},
                              {"trial": "Alves 2013b (Naming)", "year": 2013},
                              {"trial": "Pires 2020 (CBT)", "year": 2020},
                              {"trial": "Borchio 2020 (CBT)", "year": 2020}], rob)
        self.assertEqual([r["rob_overall"] for r in rows], ["low", "high", "some_concerns", None])


class PrintedWeightsAndEvents(unittest.TestCase):
    def test_a_fixed_effect_review_is_checked_with_its_own_weights(self):
        # Two heterogeneous trials: REML pools near 0.5; the review's fixed-effect weights
        # (90 / 10) give 0.9 x 0.1 + 0.1 x 0.9 = 0.18, the printed estimate.
        rows = [{"trial": "A 2020", "year": 2020, "effect": 0.1, "ci_low": 0.0, "ci_high": 0.2, "weight_percent": 90.0},
                {"trial": "B 2021", "year": 2021, "effect": 0.9, "ci_low": 0.6, "ci_high": 1.2, "weight_percent": 10.0}]
        res = {"outcome_id": "memory", "effect_type": "SMD", "estimate": 0.18, "ci_low": 0.08, "ci_high": 0.28, "k": 2}
        check = T.check_table(res, rows)
        self.assertTrue(check.usable, check.reason)
        self.assertEqual(check.matched_by, "printed_weights")
        no_w = [{**r, "weight_percent": None} for r in rows]
        self.assertFalse(T.check_table(res, no_w).usable)
        misread = [{**rows[0], "weight_percent": 50.0}, {**rows[1], "weight_percent": 50.0}]
        self.assertFalse(T.check_table(res, misread).usable)      # weights that do not reproduce it

    def test_not_estimable_lines_count_toward_k_but_are_not_pooled(self):
        rows = fig_rows() + [{"trial": "Zero 2022", "year": 2022, "events_supplement": 0, "n_supplement": 30,
                              "events_control": 0, "n_control": 30, "effect": None, "ci_low": None,
                              "ci_high": None, "weight_percent": None, "not_estimable": True}]
        check = T.check_table({**RESULT, "k": 4}, rows)
        self.assertTrue(check.usable, check.reason)
        self.assertEqual(len(check.trials), 3)

    def test_a_risk_ratio_row_from_events(self):
        t = T.row_trial({"trial": "X 2020", "events_supplement": 10, "n_supplement": 100,
                         "events_control": 20, "n_control": 100}, "RR")
        self.assertAlmostEqual(t.effect, math.log(0.5))
        self.assertAlmostEqual(t.variance, 1 / 10 - 1 / 100 + 1 / 20 - 1 / 100)


class ReviewGradeFallback(SignedOutcomes):
    TEXT = "Table 4 GRADE | Lean body mass | 35 | Serious | Not serious | Not serious | Moderate"

    def entry(self, rating, quote="Lean body mass | 35 | Serious"):
        return {"grade_rob": rating, "grade_rob_quote": quote}

    def test_both_readers_must_give_the_same_rating_with_a_quote_in_the_text(self):
        from tests.test_v3_reviews import OVERALL
        g, _ = RV.reconcile_grade_rob(OVERALL, self.entry("serious"), self.entry("serious"), self.TEXT)
        self.assertEqual(g["rating"], "serious")
        self.assertIsNone(RV.reconcile_grade_rob(OVERALL, self.entry("serious"), self.entry("not_serious"),
                                                 self.TEXT)[0])
        self.assertIsNone(RV.reconcile_grade_rob(OVERALL, self.entry("serious", "Lean mass | Serious"),
                                                 self.entry("serious"), self.TEXT)[0])
        self.assertIsNone(RV.reconcile_grade_rob(OVERALL, self.entry(None, None), self.entry("serious"),
                                                 self.TEXT)[0])

    def grade(self, rating):
        from tests.test_v3_reviews import OVERALL, RT
        rv = RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0,
                            [OVERALL, RT])
        rv.grade_rob = [{"outcome_id": "lean_body_mass", "effect_type": "MD", "estimate": 1.10,
                         "rating": rating, "quote": "q"}]
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "age": [18, 54],
                "health": "healthy"}
        return RV.grade_node("creatine", "lean_body_mass", node, [rv], date(2026, 11, 20))

    def test_serious_downgrades_once_and_the_domain_is_assessed(self):
        g = self.grade("serious")
        self.assertEqual(g.trials["rob_source"], "review_grade")
        cert = g.record["certainty"]
        self.assertNotIn("risk of bias", [x[0] for x in cert["not_assessed"]])
        self.assertIn(("risk of bias", -1), [(x[0], x[1]) for x in cert["changes"]])
        very = self.grade("very_serious").record          # never two levels from the review's word
        self.assertEqual([x[1] for x in very["certainty"]["changes"] if x[0] == "risk of bias"], [-1])

    def test_not_serious_assesses_without_a_change(self):
        g = self.grade("not_serious")
        cert = g.record["certainty"]
        self.assertNotIn("risk of bias", [x[0] for x in cert["not_assessed"] + cert["changes"]])
        self.assertTrue(any("own GRADE" in x[1] for x in cert["notes"]))

    def test_without_it_the_domain_stays_not_assessed(self):
        from tests.test_v3_reviews import OVERALL, RT
        rv = RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0,
                            [OVERALL, RT])
        g = RV.grade_node("creatine", "lean_body_mass", {"id": "adult_rt_male", "training": "resistance_training"},
                          [rv], date(2026, 11, 20))
        self.assertIn("risk of bias", [x[0] for x in g.record["certainty"]["not_assessed"]])


class FigurePhaseEndToEnd(SignedOutcomes):
    def stub(self, agent, payload, images=None):
        if agent in ("V3F", "V3FR"):
            from tests.test_v3_reviews import FACTS
            f = copy.deepcopy(FACTS)
            f["results"][0]["k"] = 3
            return f, {}
        if agent in ("V3PF", "V3PFR"):
            assert images and len(images) == len(payload["figures"]) == 2
            ids = [r["result_id"] for r in payload["results"] if r["estimate"] == 0.68]
            return {"results": [fig_entry(i) for i in ids],
                    **{"rob_" + k: copy.deepcopy(v) for k, v in ROB_FIG.items()}}, {}
        return RunEndToEnd.stub_call(self, agent, payload)

    def test_forest_plot_rows_give_the_rob_weight_share(self):
        from tests.test_v3_reviews import TEXT
        from v3 import primitives as P
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        figs = [{"id": "f1", "caption": "Risk-of-bias assessment (RoB 2).", "href": "a.jpg"},
                {"id": "f2", "caption": "Funnel plot.", "href": "b.jpg"},
                {"id": "f3", "caption": "Forest plot of lean body mass.", "href": "c.jpg"}]
        with mock.patch.object(retrieve, "discover", return_value=[{**RunEndToEnd.RECORD, "pmcid": "PMC9"}]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(P, "figures", return_value=figs), \
                mock.patch.object(P, "image", return_value=("image/png", b"\x89PNG")), \
                mock.patch.object(P, "publisher_image", return_value=None), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-20", "--no-trials"], call=self.stub), 0)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["census"]["tables_used"], 1)
        fig = data["tables"][0]["figures"]
        self.assertEqual((fig["figures_found"], fig["figures_sent"], fig["rob_trials"]), (2, 2, 3))
        used = [g for g in data["grades"] if (g.get("trials") or {}).get("table") == "used"]
        self.assertTrue(used)
        self.assertEqual({g["trials"]["rob_source"] for g in used}, {"weights"})


    def run_with_failing_figure_list(self, open_access):
        from tests.test_v3_reviews import TEXT
        from v3 import primitives as P
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        rec = {**RunEndToEnd.RECORD, "pmcid": "PMC9", "open_access": open_access}
        with mock.patch.object(retrieve, "discover", return_value=[rec]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(P, "figures", side_effect=P.SourceError("http 500 for PMC9")), \
                mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", lambda s: None):
            code = run.main(["creatine", "--as-of", "2026-11-20", "--no-trials"], call=self.stub)
        return code, json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())

    def test_a_not_open_record_without_figures_is_skipped_not_a_crash(self):
        code, data = self.run_with_failing_figure_list("N")
        self.assertEqual((code, data["status"]), (0, "draft"))
        self.assertIn("not open access", data["tables"][0]["figures"]["skipped"])

    def test_a_failed_figure_list_on_an_open_record_makes_the_run_partial(self):
        code, data = self.run_with_failing_figure_list("Y")
        self.assertEqual((code, data["status"]), (1, "partial"))
        self.assertEqual(data["errors"][0]["kind"], "per-trial table call failed")


if __name__ == "__main__":
    unittest.main()


class Rob1Overall(unittest.TestCase):
    """rules.json rob1.overall (2026-11-22): a RoB 1 traffic light with no overall column;
    the overall is derived from domains both readers copied identically."""
    def fig(self, *trials):
        return {"figure_index": 0, "tool": "rob1", "has_overall": False,
                "trials": [{"trial": t, "year": None, "overall": None, "domains": list(d)} for t, d in trials]}

    def test_any_high_is_high_all_low_is_low_else_some_concerns(self):
        f = self.fig(("Alves 2013a", ["low", "low", "high"]), ("Li 2015", ["low", "low", "low"]),
                     ("Turner 2015", ["unclear", "low", "low"]))
        out, notes = FR.reconcile_rob(f, copy.deepcopy(f))
        self.assertEqual(out, {("alves", 2013, "a"): "high", ("li", 2015, ""): "low",
                               ("turner", 2015, ""): "some_concerns"})

    def test_one_cell_read_differently_or_illegible_leaves_the_trial_unknown(self):
        a = self.fig(("Li 2015", ["low", "low", "low"]), ("Pires 2020", ["low", None, "high"]))
        b = self.fig(("Li 2015", ["low", "unclear", "low"]), ("Pires 2020", ["low", None, "high"]))
        out, notes = FR.reconcile_rob(a, b)
        self.assertEqual(out, {})
        self.assertEqual(len(notes), 2)

    def test_other_tools_without_an_overall_are_not_derived(self):
        f = self.fig(("Li 2015", ["low", "low", "low"]))
        f["tool"] = "other"
        self.assertEqual(FR.reconcile_rob(f, copy.deepcopy(f))[0], {})

    def test_the_rule_switched_off_derives_nothing(self):
        f = self.fig(("Li 2015", ["low", "low", "low"]))
        with mock.patch.object(FR.rules, "rule", return_value=False):
            self.assertEqual(FR.reconcile_rob(f, copy.deepcopy(f))[0], {})
