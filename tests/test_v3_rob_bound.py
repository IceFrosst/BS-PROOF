"""2026-11-21 (founder: items 1-3 and Frontiers images): RoB by weight bound
(certainty.rob.weight_bound), total N from a used table, the index review's value type for
newer trials, trial identification from a forest label, and the publisher's sharper figures.
Hand-entered inputs; no network, no model."""
import copy
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

from tests.test_v3_figures import ROB_FIG, fig_entry, fig_rows
from tests.test_v3_reviews import RunEndToEnd, SignedOutcomes
from tests.test_v3_trial_layer import ROB_LOW, TRIAL_TEXT
from v3 import reviews as RV
from v3 import trials as T
from v3.certainty import Evidence, rate

RES = {"outcome_id": "lean_body_mass", "effect_type": "MD", "estimate": 0.68, "ci_low": 0.26, "ci_high": 1.11,
       "k": 3, "convention": "supplement_minus_control"}


def rows(weights, robs):
    out = []
    for r, w, rob in zip(fig_rows(), weights, robs):
        out.append({**r, "weight_percent": w, "rob_overall": rob})
    return out


class Bound(unittest.TestCase):
    def check(self, weights, robs):
        c = T.check_table(RES, rows(weights, robs))
        self.assertTrue(c.usable, c.reason)
        return c

    def test_known_high_weight_over_half_decides_a_downgrade(self):
        c = self.check([60.0, 30.0, 10.0], ["high", None, None])
        self.assertEqual(T.rob_share(RES, c), (0.6, "weight_bound"))

    def test_unknown_weight_that_cannot_reach_half_decides_no_downgrade(self):
        c = self.check([60.0, 30.0, 10.0], ["low", "high", None])      # 0.3 + 0.1 <= 0.5
        share, src = T.rob_share(RES, c)
        self.assertEqual(src, "weight_bound")
        self.assertAlmostEqual(share, 0.3)

    def test_unknown_weight_that_could_tip_it_stays_unknown(self):
        c = self.check([60.0, 30.0, 10.0], [None, "high", "low"])
        self.assertEqual(T.rob_share(RES, c), (None, None))
        self.assertEqual(T.rob_bound(c)[1:], (0.3, 0.6))

    def test_exactly_half_with_unknowns_is_not_a_downgrade_only_when_certain(self):
        # threshold is strictly greater: high 0.4 + unknown 0.1 = 0.5 -> cannot exceed 0.5
        c = self.check([50.0, 40.0, 10.0], ["low", "high", None])
        self.assertEqual(T.rob_share(RES, c)[1], "weight_bound")

    def test_known_high_weight_of_exactly_half_does_not_decide_a_downgrade(self):
        # strictly greater than 0.5 downgrades; 0.5 known high + 0.1 unknown could go either way
        c = self.check([50.0, 40.0, 10.0], ["high", "low", None])
        self.assertEqual(T.rob_share(RES, c), (None, None))

    def test_certainty_says_the_share_came_from_the_bound(self):
        r = rate(Evidence(k=3, total_n=120, i2=0.0, rob_high_weight_share=0.6, rob_share_source="weight_bound"),
                 False)
        self.assertIn(("risk of bias", -1), [(x[0], x[1]) for x in r.changes])
        self.assertTrue(any("weight_bound" in x[1] for x in r.notes))


class LinesAreNotTrials(unittest.TestCase):
    """2026-11-22: a forest plot prints one line per comparison; the review's k counts trials."""
    def two_comparisons(self):
        rr = fig_rows()
        rr[2] = {**rr[2], "trial": rr[0]["trial"], "year": rr[0]["year"]}
        return rr

    def test_k_may_count_distinct_trials(self):
        c = T.check_table({**RES, "k": 2}, self.two_comparisons())
        self.assertTrue(c.usable, c.reason)
        self.assertEqual(len(c.trials), 3)                          # every line pooled

    def test_a_k_matching_neither_lines_nor_trials_is_refused(self):
        c = T.check_table({**RES, "k": 1}, self.two_comparisons())
        self.assertFalse(c.usable)
        self.assertIn("3 lines from 2 trials", c.reason)
        self.assertFalse(T.check_table({**RES, "k": 4}, fig_rows()).usable)

    def test_trial_keys(self):
        self.assertEqual(T.trial_key("SandKühler 2023 (BDS)"), T.trial_key("SandkUhler 2023"))
        self.assertNotEqual(T.trial_key("Alves 2013a"), T.trial_key("Alves 2013b"))
        self.assertNotEqual(T.trial_key("Smith 2010"), T.trial_key("Smyth 2010"))

    def test_folded_labels_agree_in_reconcile(self):
        from v3 import figure_read as FR
        a, b = fig_rows(), fig_rows()
        a[0]["trial"], b[0]["trial"] = "SandKühler 2023 (BDS)", "SandkUhler 2023 (BDS)"
        rows, notes = FR.reconcile_rows(a, b)
        self.assertIsNotNone(rows, notes)
        self.assertEqual(rows[0]["trial"], "SandKühler 2023 (BDS)")
        b[0]["trial"] = "Smyth 2023"
        a[0]["trial"] = "Smith 2023"
        self.assertIsNone(FR.reconcile_rows(a, b)[0])


class OppositeDirections(unittest.TestCase):
    """rules.json certainty.inconsistency.opposite_directions: one CI entirely above 0, another entirely below."""
    def t(self, effect, se):
        from v3.selection import Trial
        return Trial("x", effect, se * se, 0)

    def test_significant_both_ways(self):
        self.assertTrue(T.opposite_directions([self.t(0.5, 0.1), self.t(-0.5, 0.1), self.t(0.0, 1)]))

    def test_opposite_point_estimates_alone_do_not_count(self):
        self.assertFalse(T.opposite_directions([self.t(0.5, 0.1), self.t(-0.1, 0.1)]))

    def test_a_ci_touching_zero_is_not_entirely_above(self):
        self.assertFalse(T.opposite_directions([self.t(1.96 * 0.1, 0.1), self.t(-0.5, 0.1)]))


class NBound(unittest.TestCase):
    """rules.json certainty.imprecision.n_bound: an exact N range decides only when every N in it
    gives the same imprecision level."""
    def imp(self, lo, hi, crosses):
        r = rate(Evidence(k=10, total_n_range=(lo, hi), i2=0.0, rob_high_weight_share=0.0,
                          rob_share_source="weights"), crosses)
        return [c for c in r.changes if c[0] == "imprecision"], [x[0] for x in r.not_assessed]

    def test_bounds_count_each_trial_once_at_least_and_every_line_at_most(self):
        rr = [{"trial": "Close 2013-1", "year": 2013, "n_supplement": 10, "n_control": 4},
              {"trial": "Close 2013-2", "year": 2013, "n_supplement": 6, "n_control": 5},
              {"trial": "Todd 2017", "year": 2017, "n_supplement": 22, "n_control": 20}]
        self.assertEqual(T.n_bounds(rr), (14 + 42, 14 + 11 + 42))
        rr[1]["n_control"] = None
        self.assertIsNone(T.n_bounds(rr))

    def test_range_below_400_without_ci_crossing_downgrades_once(self):
        ch, na = self.imp(354, 365, False)
        self.assertEqual(ch, [("imprecision", -1, "total N between 354 and 365 < 400")])
        self.assertNotIn("imprecision: participants", na)

    def test_range_across_400_is_not_decided_without_ci_crossing(self):
        ch, na = self.imp(380, 420, False)
        self.assertEqual(ch, [])
        self.assertIn("imprecision: participants", na)

    def test_ci_crossing_decides_a_range_across_400_and_keeps_its_reason(self):
        ch, na = self.imp(380, 420, True)
        self.assertEqual(ch, [("imprecision", -1, "CI crosses a magnitude boundary (0.5 M or M)")])
        self.assertNotIn("imprecision: participants", na)

    def test_range_across_100_is_not_decided_even_with_ci_crossing(self):
        ch, na = self.imp(80, 120, True)   # the CI part stands; N could still make it -2
        self.assertEqual(ch, [("imprecision", -1, "CI crosses a magnitude boundary (0.5 M or M)")])
        self.assertIn("imprecision: participants", na)

    def test_a_printed_n_wins_over_a_range(self):
        r = rate(Evidence(k=10, total_n=500, total_n_range=(80, 120), i2=0.0, rob_high_weight_share=0.0,
                          rob_share_source="weights"), False)
        self.assertEqual([c for c in r.changes if c[0] == "imprecision"], [])


class TotalNAndValueType(SignedOutcomes):
    NODE = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "age": [18, 54],
            "health": "healthy"}

    def review(self, rows_, result_extra=None):
        from tests.test_v3_reviews import RT
        r = {**RT, "estimate": 0.68, "ci_low": 0.26, "ci_high": 1.11, "k": 3, "n": None, **(result_extra or {})}
        rv = RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0, [r])
        rv.trial_rows = [{**x, "outcome_id": "lean_body_mass", "effect_type": "MD", "pooled_estimate": 0.68}
                         for x in rows_]
        return rv

    def test_total_n_is_summed_from_a_used_table(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review(rows([33.3] * 3, ["low"] * 3))],
                          date(2026, 11, 21))
        self.assertEqual(g.trials["table"], "used")
        self.assertEqual(g.record["total_n"], 120)
        self.assertTrue(any("total N 120 summed" in f for f in g.record["flags"]))
        self.assertNotIn("imprecision: participants", [x[0] for x in g.record["certainty"]["not_assessed"]])

    def test_two_comparisons_of_one_trial_are_not_summed(self):
        rr = rows([33.3] * 3, ["low"] * 3)
        rr[2] = {**rr[2], "trial": rr[0]["trial"], "year": rr[0]["year"]}
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review(rr, {"k": 2})], date(2026, 11, 22))
        self.assertEqual(g.trials["table"], "used")
        self.assertIsNone(g.record["total_n"])
        self.assertIn("a trial has several comparisons in the table; total N not summed (between 80 and 120)",
                      g.record["flags"])
        self.assertIn("imprecision: participants", [x[0] for x in g.record["certainty"]["not_assessed"]])

    def test_a_used_table_gives_k_i2_and_directions_the_review_does_not_print(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE,
                          [self.review(rows([33.3] * 3, ["low"] * 3), {"k": None, "i2_percent": None, "is_subgroup": False})],
                          date(2026, 11, 22))
        self.assertEqual(g.trials["table"], "used")
        self.assertEqual(g.record["k"], 3)
        self.assertIn("k 3 counted from the review's per-trial table", g.record["flags"])
        self.assertTrue(any(f.startswith("I^2 ") and "computed from" in f for f in g.record["flags"]))
        self.assertNotIn("inconsistency", [x[0] for x in g.record["certainty"]["not_assessed"]])

    def test_a_printed_i2_is_never_replaced(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE,
                          [self.review(rows([33.3] * 3, ["low"] * 3), {"i2_percent": 70})], date(2026, 11, 22))
        self.assertFalse(any("computed from" in f for f in g.record["flags"]))
        self.assertIn("inconsistency", [x[0] for x in g.record["certainty"]["changes"]])

    def test_a_missing_arm_n_leaves_the_total_unknown(self):
        rr = rows([33.3] * 3, ["low"] * 3)
        rr[0]["n_control"] = None
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review(rr)], date(2026, 11, 21))
        self.assertIsNone(g.record["total_n"])

    def test_the_review_value_type_needs_both_readers_and_a_quote(self):
        text = "We pooled change-from-baseline values for all outcomes."
        e = {"value_type": "change", "value_type_quote": "We pooled change-from-baseline values"}
        self.assertEqual(RV.reconcile_value_type(RES, e, dict(e), text)["value_type"], "change")
        self.assertIsNone(RV.reconcile_value_type(RES, e, {**e, "value_type": "final"}, text))
        self.assertIsNone(RV.reconcile_value_type(RES, e, {**e, "value_type_quote": "not there"}, text))
        self.assertIsNone(RV.reconcile_value_type(RES, e, {**e, "value_type": "mixed"}, text))


class Identify(unittest.TestCase):
    def raw(self, pmid, author, title="Vitamin D and fractures: a randomized trial", synthesis=False):
        return {"pmid": pmid, "doi": f"10.1/{pmid}", "authorString": f"{author} MS, Other A.", "title": title,
                "pubYear": "2022", "firstPublicationDate": "2022-07-28",
                "pubTypeList": {"pubType": ["Meta-Analysis"] if synthesis else ["Randomized Controlled Trial"]}}

    def test_one_matching_paper_is_identified_more_are_not(self):
        from v3_extract import trials as TS
        self.assertEqual(TS.label_parts("Bischoff-Ferrari 2016", None), ("bischoff-ferrari", 2016))
        self.assertEqual(TS.label_parts("SandKühler 2023 (BDS)", None), ("sandkuhler", 2023))
        self.assertEqual(TS.label_parts("Pham‡", None), ("pham", None))
        with mock.patch.object(TS.P, "search", return_value=[self.raw("1", "LeBoff"),
                                                             self.raw("2", "Manson"),
                                                             self.raw("3", "LeBoff", synthesis=True)]):
            rec, why = TS.identify("Leboff 2022", None, "vitamin_d", "fracture_any")
            self.assertEqual((rec["id"], why), ("doi:10.1/1", ""))
        with mock.patch.object(TS.P, "search", return_value=[self.raw("1", "LeBoff"), self.raw("4", "LeBoff")]):
            self.assertEqual(TS.identify("Leboff 2022", None, "vitamin_d", "fracture_any"),
                             (None, "2 candidate papers: not identified"))
        self.assertEqual(TS.identify("Camargo", None, "vitamin_d", "respiratory_infection")[1],
                         "label gives no first author and year")


class PublisherImages(unittest.TestCase):
    def test_frontiers_url_and_fallbacks(self):
        from sources import figures as F
        seen = []
        with mock.patch.object(F, "_fetch", side_effect=lambda url, name, t: seen.append(url) or None):
            self.assertIsNone(F.publisher_image("10.3389/fnut.2024.1424972", "fnut-11-1424972-g007.jpg"))
        self.assertEqual(seen[0], "https://www.frontiersin.org/files/Articles/1424972/"
                                  "fnut-11-1424972-HTML-r1/image_m/fnut-11-1424972-g007.jpg")
        self.assertEqual(len(seen), len(F.FRONTIERS_FOLDERS))
        self.assertIsNone(F.publisher_image("10.1136/bmj.l4673", "bmj-g1.jpg"))
        with mock.patch.object(F, "_fetch", return_value=("image/jpeg", b"x" * (F.MAX_IMAGE_BYTES + 1))):
            self.assertIsNone(F.publisher_image("10.3389/fnut.2024.1424972", "fnut-11-1424972-g007.jpg"))

    def test_webp_is_an_image(self):
        from sources import figures as F
        self.assertEqual(F._media(b"RIFF\x00\x00\x00\x00WEBPVP8 "), "image/webp")
        self.assertIsNone(F._media(b"<html>"))


class BoundPhaseEndToEnd(SignedOutcomes):
    """The figure table is usable but its RoB figure has no overall: the heaviest trial is
    read with RoB 2 (low), which decides the bound; the grade's RoB comes from it."""

    def stub(self, agent, payload, images=None):
        if agent in ("V3F", "V3FR"):
            from tests.test_v3_reviews import FACTS
            f = copy.deepcopy(FACTS)
            f["results"][0]["k"] = 3
            return f, {}
        if agent in ("V3PF", "V3PFR"):
            ids = [r["result_id"] for r in payload["results"] if r["estimate"] == 0.68]
            rr = fig_rows()
            for x, w in zip(rr, (70.0, 20.0, 10.0)):
                x["weight_percent"] = w
            return {"results": [fig_entry(i, rows=rr) for i in ids],
                    **{"rob_" + k: v for k, v in {**ROB_FIG, "has_overall": False}.items()}}, {}
        if agent in ("V3RB", "V3RBR"):
            return copy.deepcopy(ROB_LOW), {}
        return RunEndToEnd.stub_call(self, agent, payload)

    def test_no_reads_while_v3_rob_is_not_validated(self):
        data, ident = self.run_it()
        ident.assert_not_called()                                   # rob2.v3_reads_in_grades false
        self.assertEqual(data["rob_bound"], [])
        used = [g for g in data["grades"] if (g.get("trials") or {}).get("table") == "used"]
        self.assertEqual({g["trials"]["rob_source"] for g in used}, {None})

    def test_the_heaviest_trial_decides(self):
        from tests.test_v3_trial_layer import set_rule
        set_rule(self.tmp, "rob2.v3_reads_in_grades", True)
        data, ident = self.run_it()
        self.assertEqual(ident.call_count, 1)                       # 70 % of the weight decides it
        (entry,) = data["rob_bound"]
        self.assertEqual((entry["decided"], entry["reads"][0]["overall"]), (0.0, "low"))
        self.assertEqual(data["census"]["rob_bound_decided"], 1)
        used = [g for g in data["grades"] if (g.get("trials") or {}).get("table") == "used"]
        self.assertEqual({g["trials"]["rob_source"] for g in used}, {"weight_bound"})

    def run_it(self):
        from tests.test_v3_reviews import TEXT
        from v3 import primitives as P
        from v3_extract import retrieve, run
        from v3_extract import trials as TS
        out = Path(tempfile.mkdtemp())
        figs = [{"id": "f3", "caption": "Forest plot of lean body mass.", "href": "c.jpg"}]
        paper = {"id": "doi:10.1/smith", "title": "Smith trial", "pmcid": "PMC1"}
        with mock.patch.object(retrieve, "discover", return_value=[{**RunEndToEnd.RECORD, "pmcid": "PMC9"}]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(P, "figures", return_value=figs), \
                mock.patch.object(P, "image", return_value=("image/png", b"\x89PNG")), \
                mock.patch.object(P, "publisher_image", return_value=None), \
                mock.patch.object(TS, "identify", return_value=(paper, "")) as ident, \
                mock.patch.object(TS, "text", return_value=(TRIAL_TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-21", "--no-trials"], call=self.stub), 0)
        return json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text()), ident


if __name__ == "__main__":
    unittest.main()
