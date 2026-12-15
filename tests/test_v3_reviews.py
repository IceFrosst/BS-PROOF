"""v3 review layer (docs/V3.md §11, milestone M3): quote verification, the two-reader
rule, AMSTAR counting, search dates, form matching, grading from review facts, and
the run script end to end with a stub model and fixture text. No network, no model."""
import copy
import json
import shutil
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

from v3 import reviews as RV
from v3 import nodes, rules, vocab

# A review text built from Delpino 2022's abstract (verified 2026-11-09, PMID 35986981).
TEXT = ("[ABSTRACT] Based on PRISMA guidelines, we searched ... (PROSPERO register: CRD42020207122) "
        "until May 2022. Thirty-five studies were included, with 1192 participants. Overall (i.e., inclusion "
        "of all studies with and without exercise training interventions) revealed that creatine increased "
        "LBM by 0.68 kg (95% confidence interval [CI], 0.26-1.11). Subanalyses revealed greater gains in LBM "
        "when creatine was combined with resistance training (mean difference [MD], 1.10 kg; 95% CI, "
        "0.56–1.65), regardless of age.")

OVERALL = {"outcome_id": "lean_body_mass", "outcome_text": "LBM", "measure": None, "population_text": "adults",
           "population": {"sex": None, "training": "mixed", "age_min": None, "age_max": None, "age_quote": None,
                          "nutrient_status": None,
                          "health": "healthy", "condition": None},
           "is_subgroup": False, "subgroup_split": None, "interaction_p": None, "prespecified": None,
           "ingredient_alone": True, "forms": ["creatine monohydrate"], "effect_type": "MD",
           "convention": "supplement_minus_control", "unit": "kg", "estimate": 0.68, "ci_low": 0.26,
           "ci_high": 1.11, "ci_level": 95, "k": 35, "n": 1192, "i2_percent": None, "control_events": None,
           "control_total": None, "egger_p": None, "grade": None, "rob_trials_high": None,
           "rob_trials_total": None, "quote": "creatine increased LBM by 0.68 kg (95% confidence interval [CI], 0.26-1.11)"}
RT = {**copy.deepcopy(OVERALL), "is_subgroup": True, "subgroup_split": "by_trial", "k": 12, "n": None,
      "population": {**OVERALL["population"], "training": "resistance_training"},
      "estimate": 1.10, "ci_low": 0.56, "ci_high": 1.65,
      "quote": "(mean difference [MD], 1.10 kg; 95% CI, 0.56–1.65)"}
FACTS = {"is_meta_analysis": True, "search_date": "until May 2022", "search_date_quote": "until May 2022",
         "results": [OVERALL, RT]}
AMSTAR_ALL_YES = {"items": {k: {"answer": "yes", "quote": "x"} for k in RV.CRITICAL}}


class Verify(unittest.TestCase):
    def test_good_quotes_pass(self):
        self.assertEqual(RV.verify(OVERALL, TEXT), [])
        self.assertEqual(RV.verify(RT, TEXT), [])

    def test_quote_not_in_text_or_number_not_in_quote_is_refused(self):
        self.assertIn("quote not found in the review text",
                      RV.verify({**OVERALL, "quote": "creatine increased LBM by 0.86 kg"}, TEXT))
        self.assertIn("ci_high 1.12 not in the quote", RV.verify({**OVERALL, "ci_high": 1.12}, TEXT))

    def test_sign_must_match(self):
        q = "a non-significant increase of 0.29 kg (95% CI, -0.43 to 1.01) for females"
        r = {**OVERALL, "estimate": 0.29, "ci_low": 0.43, "ci_high": 1.01, "quote": q}
        self.assertIn("ci_low 0.43 not in the quote", RV.verify(r, q))

    def test_minus_sign_set_apart_by_a_space_is_still_the_sign(self):
        # magnesium run 20261212_020216 (BMC typesetting): refused as +17.36 before
        q = "The mean post-intervention SOL in the intervention group was − 17.36 min lower (95% CI: − 27.27 to − 7.44, p = 0.0006)"
        r = {"quote": q, "estimate": -17.36, "ci_low": -27.27, "ci_high": -7.44}
        self.assertEqual(RV.verify(r, q), [])
        self.assertIn("estimate 17.36 not in the quote", RV.verify({**r, "estimate": 17.36}, q))
        # a range written with spaced hyphens is still a range, not a negative bound
        q2 = "SMD 0.30 (95% CI 0.10 - 0.50)"
        self.assertEqual(RV.verify({"quote": q2, "estimate": 0.30, "ci_low": 0.10, "ci_high": 0.50}, q2), [])
        # a word followed by a dash is not a sign
        q3 = "lean mass – 0.68 kg (0.26 to 1.11)"
        self.assertEqual(RV.verify({"quote": q3, "estimate": 0.68, "ci_low": 0.26, "ci_high": 1.11}, q3), [])

    def test_table_row_quoted_cell_by_cell_matches_run_together_text(self):
        # Measured 2026-11-10 (doi:10.3390/nu18060909): cells arrive without separators.
        text = "gender 0.0910.76<1%44.79%*male370.55[0.32, 0.79] <0.001 female40.45[-0.18, 1.09] 0.16"
        row = {**OVERALL, "estimate": 0.55, "ci_low": 0.32, "ci_high": 0.79,
               "quote": "Male|37|0.55|[0.32, 0.79]"}
        self.assertEqual(RV.verify(row, text), [])
        wrong = {**row, "estimate": 0.65, "quote": "Male|35|0.65|[0.32, 0.79]"}   # other numbers
        self.assertIn("quote not found in the review text", RV.verify(wrong, text))
        reworded = {**OVERALL, "estimate": 1.1, "ci_low": 0.56, "ci_high": 1.65,
                    "quote": "MD, 1.10 kg; 95% CI, 0.56-1.65"}                     # abbreviated
        self.assertIn("quote not found in the review text", RV.verify(reworded, TEXT))


class AgeRanges(unittest.TestCase):
    """Founder 2026-11-10: readers copy printed ages; code matches ranges."""
    OLDER, ADULT = {"age": [55, None]}, {"age": [18, 54]}

    def m(self, lo, hi, node):
        return nodes.age_match({"age_min": lo, "age_max": hi}, node)

    def test_ranges(self):
        self.assertEqual(self.m(60, None, self.OLDER), "same")       # '>=60' lies inside 55+
        self.assertEqual(self.m(60, None, self.ADULT), "disjoint")
        self.assertEqual(self.m(49, 69, self.OLDER), "contains")     # overlaps: mixed, direct
        self.assertEqual(self.m(18, 30, self.ADULT), "same")
        self.assertEqual(self.m(None, None, self.ADULT), "contains") # not stated: mixed
        self.assertEqual(self.m(None, 40, self.ADULT), "contains")   # 'under 40'
        # nodes.json age_edge (founder 2026-12-12): meeting only at the boundary year is disjoint
        self.assertEqual(self.m(0.25, 18, {"age": [18, None]}), "disjoint")  # '3 months to 18 years'
        self.assertEqual(self.m(0.25, 18, {"age": [0, 17]}), "contains")
        self.assertEqual(self.m(18, 55, self.OLDER), "disjoint")
        self.assertEqual(self.m(12, 19, {"age": [18, None]}), "contains")

    def test_age_must_be_printed(self):
        text = "Older adults (≥60 years); 10 effect sizes"
        r = {**OVERALL, "population": {**OVERALL["population"], "age_min": 60, "age_quote": "Older adults (≥60 years)"}}
        self.assertEqual(RV.check_age(r, text), (r, []))
        wrong = {**r, "population": {**r["population"], "age_min": 65}}
        fixed, notes = RV.check_age(wrong, text)
        self.assertIsNone(fixed["population"]["age_min"])
        self.assertIn("not in the age quote", notes[0])

    def test_mean_age_places_only_at_or_above_the_cut(self):
        # nodes.json age_mean_older_cut (founder 2026-11-17): trigger, creatine run
        # 20261114_163639, postmenopausal women (mean age ~62) graded as women 18-54.
        def mm(mean, node):
            return nodes.age_match({"age_min": None, "age_max": None, "age_mean": mean}, node)
        self.assertEqual(mm(62, self.OLDER), "same")
        self.assertEqual(mm(62, self.ADULT), "disjoint")
        self.assertEqual(mm(55, self.ADULT), "disjoint")
        self.assertEqual(mm(54.9, self.ADULT), "contains")  # a lower mean does not bound the range
        self.assertEqual(mm(30, self.OLDER), "contains")
        female = {"sex": "female", "training": "resistance_training", "age": [18, 54]}
        pop = {"sex": "female", "training": "resistance_training", "age_mean": 62}
        self.assertEqual(nodes.match(pop, female), "disjoint")
        self.assertEqual(nodes.unstated_axes(pop, {"age": [55, None]}), [])
        self.assertEqual(nodes.unstated_axes({**pop, "age_mean": 40}, {"age": [55, None]}), ["age"])

    def test_months_and_one_wrong_bound(self):
        # vitamin C run 20261212_150640, doi:10.1007/s00228-018-2601-7: '3 months' (0.25
        # years) failed, both bounds were wiped and a children's review counted as adults.
        text = "Results: 3135 children aged 3 months to 18 years were included."
        pop = {**OVERALL["population"], "age_min": 0.25, "age_max": 18,
               "age_quote": "3135 children aged 3 months to 18 years"}
        self.assertEqual(RV.check_age({**OVERALL, "population": pop}, text)[1], [])
        # a misread bound is wiped alone; the printed one stays
        fixed, notes = RV.check_age({**OVERALL, "population": {**pop, "age_min": 3}}, text)
        self.assertEqual((fixed["population"]["age_min"], fixed["population"]["age_max"]), (None, 18))
        self.assertEqual(notes, ["age age_min 3 not in the age quote; that bound treated as not stated"])
        # months are read only when the quote speaks of months
        years = {**pop, "age_min": 0.25, "age_quote": "children aged 3 to 18 years"}
        fixed, _ = RV.check_age({**OVERALL, "population": years}, "children aged 3 to 18 years")
        self.assertIsNone(fixed["population"]["age_min"])

    def test_mean_age_must_be_printed(self):
        text = "Seven RCTs enrolled postmenopausal women (mean age ≈ 62 y)."
        r = {**OVERALL, "population": {**OVERALL["population"], "age_mean": 62,
                                       "age_quote": "postmenopausal women (mean age ≈ 62 y)"}}
        self.assertEqual(RV.check_age(r, text), (r, []))
        wrong = {**r, "population": {**r["population"], "age_mean": 65}}
        fixed, notes = RV.check_age(wrong, text)
        self.assertIsNone(fixed["population"]["age_mean"])
        self.assertIn("age_mean 65 not in the age quote", notes[0])

    def test_a_printed_range_wins_over_a_mean(self):
        # creatine v3.3, doi:10.3389/fnut.2026.1919884: '>=60' was lost because the
        # reader also gave the mean and joined two passages with '...'.
        text = "Participants were aged ≥60 years. Across trials the pooled mean age of 67.4 ± 6.5 years."
        pop = {**OVERALL["population"], "age_min": 60, "age_mean": 67.4,
               "age_quote": "participants were aged ≥60 years ... pooled mean age of 67.4 ± 6.5 years"}
        fixed, notes = RV.check_age({**OVERALL, "population": pop}, text)
        self.assertEqual(fixed["population"]["age_min"], 60)
        self.assertIsNone(fixed["population"]["age_mean"])
        self.assertEqual(notes, ["age_mean dropped: a range is printed"])
        # a mean the quote does not print no longer wipes the range
        pop2 = {**pop, "age_mean": 76, "age_quote": "aged ≥60 years"}
        fixed, _ = RV.check_age({**OVERALL, "population": pop2}, text)
        self.assertEqual(fixed["population"]["age_min"], 60)
        # each passage of an elided quote must still be in the text
        pop3 = {**pop, "age_quote": "aged ≥60 years ... invented passage 60"}
        fixed, notes = RV.check_age({**OVERALL, "population": pop3}, text)
        self.assertIsNone(fixed["population"]["age_min"])
        self.assertIn("age quote not found", notes[-1])


class Reconcile(unittest.TestCase):
    def test_identical_readings_kept(self):
        kept, refused = RV.reconcile([OVERALL, RT], [copy.deepcopy(RT), copy.deepcopy(OVERALL)])
        self.assertEqual(len(kept), 2)
        self.assertEqual(refused, [])

    def test_a_field_only_one_reader_fills_becomes_unknown(self):
        other = copy.deepcopy(OVERALL)
        other["population"]["nutrient_status"] = "not_applicable"
        other["i2_percent"] = 25
        kept, refused = RV.reconcile([OVERALL], [other])
        self.assertEqual(len(kept), 1)
        self.assertIsNone(kept[0]["i2_percent"])           # single reading never enters a grade
        self.assertIsNone(kept[0]["population"]["nutrient_status"])

    def test_missing_reading_refused_disputed_population_kept_as_unknown(self):
        other = copy.deepcopy(OVERALL)
        other["population"]["training"] = "resistance_training"
        kept, refused = RV.reconcile([OVERALL, RT], [other])
        # Founder 2026-11-10: a disputed trait is unknown (not mixed); the result is kept.
        self.assertEqual(len(kept), 1)
        self.assertEqual(kept[0]["population"]["disputed"], ["training"])
        self.assertIsNone(kept[0]["population"]["training"])
        self.assertTrue(any("did not report" in why for _, why in refused))

    def test_two_wordings_of_a_condition_are_both_kept(self):
        m = RV.merge_population({"health": "condition", "condition": "nocturnal leg cramps"},
                                {"health": "condition", "condition": "idiopathic leg cramps"})
        self.assertIsNone(m["condition"])
        self.assertEqual(m["conditions"], ["nocturnal leg cramps", "idiopathic leg cramps"])
        self.assertNotIn("disputed", m)

    def test_disputed_age_bound_makes_age_unknown(self):
        a, b = copy.deepcopy(OVERALL), copy.deepcopy(OVERALL)
        a["population"].update(age_min=60, age_max=None)
        b["population"].update(age_min=65, age_max=None)
        kept, _ = RV.reconcile([a], [b])
        self.assertEqual(kept[0]["population"]["disputed"], ["age"])
        self.assertIsNone(kept[0]["population"]["age_min"])

    def test_mean_age_from_one_reader_or_disputed_is_unknown(self):
        a, b = copy.deepcopy(OVERALL), copy.deepcopy(OVERALL)
        a["population"]["age_mean"] = 62
        kept, _ = RV.reconcile([a], [b])
        self.assertIsNone(kept[0]["population"]["age_mean"])
        b["population"]["age_mean"] = 61
        kept, _ = RV.reconcile([a], [b])
        self.assertEqual(kept[0]["population"]["disputed"], ["age"])
        b["population"]["age_mean"] = 62
        kept, _ = RV.reconcile([a], [b])
        self.assertEqual(kept[0]["population"]["age_mean"], 62)

    def test_study_designs_kept_only_when_both_readers_agree(self):
        rct = {**OVERALL, "designs": "rct_only", "designs_quote": "Thirty-five studies were included"}
        mixed = {**OVERALL, "designs": "includes_non_randomised", "designs_quote": "x"}
        kept, _ = RV.reconcile([rct], [copy.deepcopy(rct)])
        self.assertEqual(kept[0]["designs"], "rct_only")
        kept, _ = RV.reconcile([rct], [mixed])
        self.assertIsNone(kept[0]["designs"])
        self.assertTrue(kept[0]["designs_disputed"])
        kept, _ = RV.reconcile([rct], [{**OVERALL, "designs": None}])
        self.assertIsNone(kept[0]["designs"])               # one reader alone never decides
        self.assertFalse(kept[0]["designs_disputed"])

    def test_designs_need_a_quote_in_the_text(self):
        ok = {**OVERALL, "designs": "rct_only", "designs_quote": "Thirty-five studies were included"}
        self.assertEqual(RV.check_design(ok, TEXT), (ok, []))
        for bad in ({**ok, "designs_quote": None}, {**ok, "designs_quote": "only RCTs were pooled"}):
            r, notes = RV.check_design(bad, TEXT)
            self.assertIsNone(r["designs"])
            self.assertTrue(notes)

    def test_effect_conflict_still_refuses(self):
        other = {**copy.deepcopy(OVERALL), "convention": "control_minus_supplement"}
        kept, refused = RV.reconcile([OVERALL], [other])
        self.assertEqual(kept, [])
        self.assertTrue(any("convention" in why for _, why in refused))


class CountsFromBMJ2025(unittest.TestCase):
    """The vitamin D demo (BMJ 2025, doi:10.1136/bmj-2025-088050): identical estimates and CIs."""
    HIP1 = {**OVERALL, "outcome_id": "hip_fracture", "effect_type": "RR", "convention": None, "unit": None,
            "estimate": 1.13, "ci_low": 1.00, "ci_high": 1.27, "k": 15, "n": 74344,
            "quote": "Vitamin D has little to no effect on the risk of hip fracture (15 trials; 72 344 participants; 1.13, 1.00 to 1.27"}

    def test_a_count_contradicting_its_own_quote_is_dropped(self):
        r, notes = RV.check_counts(self.HIP1)
        self.assertIsNone(r["n"])                       # the reader typed 74 344; its quote says 72 344
        self.assertEqual(r["k"], 15)
        self.assertTrue(notes)
        ok, notes = RV.check_counts({**self.HIP1, "n": 72344})
        self.assertEqual((ok["n"], notes), (72344, []))

    def test_spelled_out_counts_are_read(self):
        r = {**OVERALL, "k": 4, "quote": "In the four trials with resistance training, pooled MD was +0.32 kg"}
        self.assertEqual(RV.check_counts(r)[0]["k"], 4)
        self.assertIsNone(RV.check_counts({**r, "k": 5})[0]["k"])

    def test_counts_the_paper_prints_twice_become_unknown_not_refused(self):
        a = {**self.HIP1, "outcome_id": "fracture_any", "estimate": 1.00, "ci_low": 0.95, "ci_high": 1.06,
             "k": 36, "n": 92045, "quote": "(36 trials, 92 045 participants; 1.00, 0.95 to 1.06; high certainty)"}
        b = {**a, "n": 92415, "quote": "(36 trials, 92 415 participants; risk ratio 1.00, 95% CI 0.95 to 1.06"}
        kept, refused = RV.reconcile([RV.check_counts(a)[0]], [RV.check_counts(b)[0]])
        self.assertEqual(len(kept), 1)
        self.assertIsNone(kept[0]["n"])
        self.assertEqual(kept[0]["k"], 36)

    def test_what_the_result_is_still_refuses(self):
        b = {**OVERALL, "ingredient_alone": False}
        self.assertEqual(RV.reconcile([OVERALL], [b])[0], [])

    def test_condition_wording_is_not_a_conflict(self):
        a = copy.deepcopy(OVERALL); a["population"].update(health="condition", condition="critically ill")
        b = copy.deepcopy(a); b["population"]["condition"] = "critical illness"
        kept, _ = RV.reconcile([a], [b])
        self.assertEqual(len(kept), 1)
        self.assertIsNone(kept[0]["population"]["condition"])


class AmstarAndDates(unittest.TestCase):
    def test_flaws_counted_and_unknown_is_none(self):
        self.assertEqual(RV.amstar_flaws(AMSTAR_ALL_YES["items"]), 0)
        items = copy.deepcopy(AMSTAR_ALL_YES["items"])
        items["excluded_studies_justified"]["answer"] = "no"
        items["publication_bias_assessed"]["answer"] = "partial_yes"
        self.assertEqual(RV.amstar_flaws(items), 1)
        items["protocol_registered"]["answer"] = None
        self.assertIsNone(RV.amstar_flaws(items))

    def test_search_dates_take_the_last_possible_day(self):
        self.assertEqual(RV.search_date("until May 2022"), "2022-05-31")
        self.assertEqual(RV.search_date("between May 1, 2020 and April 30, 2024"), "2024-04-30")  # Jolliffe 2025
        self.assertEqual(RV.search_date("to 30 April 2024"), "2024-04-30")
        self.assertEqual(RV.search_date("from inception until September 2021"), "2021-09-30")
        self.assertEqual(RV.search_date("2019"), "2019-12-31")
        self.assertEqual(RV.search_date("from 1966 to 2011"), "2011-12-31")
        self.assertEqual(RV.search_date("from database inception to 5th August 2025"), "2025-08-05")
        self.assertIsNone(RV.search_date("not stated"))
        # A day the month lacks (a review printed "September 31, 2024") is the month alone.
        self.assertEqual(RV.search_date("up to September 31, 2024"), "2024-09-30")
        self.assertEqual(RV.search_date("to 31 June 2023"), "2023-06-30")
        self.assertEqual(RV.search_date("until 2023-02-30"), "2023-02-28")
        self.assertEqual(RV.search_date("2025-08-28"), "2025-08-28")            # ISO, as reader 2 wrote it
        self.assertEqual(RV.search_date("2025-08"), "2025-08-31")

    def test_form_matching_is_unique_or_unknown(self):
        self.assertEqual(RV._form_rule("creatine", ["creatine monohydrate (CrM)"]), "reference")
        self.assertEqual(RV._form_rule("creatine", ["creatine hcl"]), "rule_b")
        self.assertEqual(RV._form_rule("creatine", ["creatine"]), "unknown")       # which form?
        self.assertEqual(RV._form_rule("creatine", []), "unknown")
        self.assertEqual(RV._form_rule("vitamin_d", ["vitamin D"]), "unknown")    # could be D2
        self.assertEqual(RV._form_rule("vitamin_d", ["cholecalciferol"]), "reference")
        self.assertEqual(RV._form_rule("magnesium", []), "own")


class SignedOutcomes(unittest.TestCase):
    """Grading needs vocab/v3/outcomes.json signed; tests sign it in a temporary copy."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        for f in vocab.VOCAB_DIR.glob("*.json"):
            shutil.copy(f, self.tmp / f.name)
        p = self.tmp / "outcomes.json"
        d = json.loads(p.read_text())
        for it in d["items"].values():
            it.update(status="signed", signed_by="test", signed_on="2026-11-09",
                      signed_value=copy.deepcopy(it["value"]))
        p.write_text(json.dumps(d))
        self.patch = mock.patch.object(vocab, "VOCAB_DIR", self.tmp)
        self.patch.start()
        # No test reaches Europe PMC: the newer-trial search finds nothing unless a test
        # patches it (tests/test_v3_trial_layer.py).
        from v3_extract import trials as trials_src
        self.no_trials = mock.patch.object(trials_src, "discover", return_value=[])
        self.no_trials.start()
        rules.clear_cache()

    def tearDown(self):
        self.patch.stop()
        self.no_trials.stop()
        rules.clear_cache()


class GradeFromReviews(SignedOutcomes):
    def review(self, rid="doi:10.1016/j.nut.2022.111791", flaws=0, results=None):
        return RV.ReviewFacts(rid, "Delpino 2022", "full_text", "2022-05-31", flaws,
                              results if results is not None else [OVERALL, RT])

    def test_node_gets_the_direct_subset(self):
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review()], date(2026, 11, 9))
        self.assertEqual(g.result["estimate"], 1.10)          # by-trial RT subset beats the mixed overall
        self.assertEqual(g.record["letter"], "A")
        self.assertEqual(g.record["status"], "incomplete")   # RoB and I^2 not reported

    def test_unreported_k_is_unknown_never_zero_trials(self):
        # Measured 2026-11-13 (vitamin D strength, doi:10.1016/j.jsams.2014.07.022): an SMD
        # with a CI but no k read "no evidence" because k None became 0 (invariant 5).
        r = {**OVERALL, "k": None, "n": None, "i2_percent": None, "egger_p": 0.01}
        node = {"id": "adults", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[r])], date(2026, 11, 9))
        self.assertNotEqual(g.record["label"], "no_evidence")
        self.assertNotEqual(g.record["letter"], "?")
        self.assertIsNone(g.record["k"])
        self.assertEqual(g.record["status"], "incomplete")
        domains = [x[0] for x in g.record["certainty"]["not_assessed"]]
        self.assertIn("publication bias", domains)           # Egger needs k >= 10: not checkable
        self.assertIn("inconsistency", domains)

    def test_study_design_sets_the_starting_certainty(self):
        # Measured 2026-11-13 (vitamin D, doi:10.3390/nu14102134): 1 RCT + 3 cohorts, N 5.8 M,
        # had started at RCT certainty.
        node = {"id": "adults", "health": "healthy"}
        start = lambda g: g.record["certainty"]["changes"][0]
        na = lambda g: [x[0] for x in g.record["certainty"]["not_assessed"]]
        def grade(**kw):
            return RV.grade_node("creatine", "lean_body_mass", node,
                                 [self.review(results=[{**OVERALL, **kw}])], date(2026, 11, 9))
        rct, obs, unk = grade(designs="rct_only"), grade(designs="includes_non_randomised"), grade()
        self.assertEqual(start(rct)[2], "rct")
        self.assertNotIn("study design", na(rct))
        self.assertEqual(start(obs)[2], "includes non-randomised studies")
        levels = ["very_low", "low", "moderate", "high"]
        self.assertLess(levels.index(obs.record["certainty"]["level"]),
                        levels.index(rct.record["certainty"]["level"]))
        self.assertIn("study design", na(unk))              # not stated: incomplete, never silent

    def test_randomised_only_review_preferred_over_a_newer_mixed_design_one(self):
        node = {"id": "adults", "health": "healthy"}
        old = RV.ReviewFacts("doi:10.1/rct", "RCTs", "full_text", "2020-01-01", 0,
                             [{**OVERALL, "designs": "rct_only"}])
        new = RV.ReviewFacts("doi:10.1/mixed", "mixed", "full_text", "2024-01-01", 0,
                             [{**OVERALL, "designs": "includes_non_randomised"}])
        g = RV.grade_node("creatine", "lean_body_mass", node, [new, old], date(2026, 11, 9))
        self.assertEqual(g.index, "doi:10.1/rct")

    def test_no_rt_node_borrows_with_a_downgrade(self):
        node = {"id": "adult_no_rt", "training": "no_resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review()], date(2026, 11, 9))
        self.assertEqual(g.result["estimate"], 0.68)          # only the mixed overall contains this node
        self.assertEqual(g.record["letter"], "C")

    def test_a_measure_without_a_usable_mid_is_never_the_offer(self):
        # D4: squat 1RM in kg (no signed strength MID) must not hide the review's SMD.
        kg = {**OVERALL, "outcome_id": "muscle_strength", "effect_type": "MD", "unit": "kg",
              "estimate": 9.0, "ci_low": 4.0, "ci_high": 14.0, "k": 20,
              "population": {**OVERALL["population"], "training": "resistance_training"}}
        smd = {**OVERALL, "outcome_id": "muscle_strength", "effect_type": "SMD", "unit": None,
               "estimate": 0.3, "ci_low": 0.1, "ci_high": 0.5, "k": 30}
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "muscle_strength", node, [self.review(results=[kg, smd])],
                          date(2026, 11, 9))
        self.assertEqual(g.result["effect_type"], "SMD")
        self.assertIsNotNone(g.record["category"])

    def test_a_mid_written_as_text_refuses_a_mean_difference(self):
        # magnesium run 20261212_134553 re-graded with the O4 cramp groups: muscle_cramps'
        # signed MID is a sentence ("binary_outcomes fallback ...; none for the others"), and
        # "cramps per week" (MD, unit None) reached the natural scale and crashed dividing it.
        md = {**OVERALL, "outcome_id": "muscle_cramps", "effect_type": "MD", "unit": None,
              "estimate": -0.47, "ci_low": -1.14, "ci_high": 0.2}
        inp, why = RV._grade_input("muscle_cramps", md, None)
        self.assertIsNone(inp)
        self.assertIn("natural-unit MID", why)
        from v3 import magnitude
        with self.assertRaises(ValueError):
            magnitude.scale_for("muscle_cramps", "natural")

    def test_a_unit_the_mid_lists_is_converted_and_others_refused(self):
        # DECISIONS O7 (omega-3 run 20261214_234426): 74 triglyceride mean differences in mg/dL
        # and 39 in mmol/L. Only a conversion the signed MID itself lists is applied.
        tg = {"mid": 0.6, "unit": "mmol/L", "convert": {"mg/dL": {"divide_by": 88.57}}}
        self.assertEqual(RV.to_mid_unit("mmol/L", tg), 1.0)
        self.assertEqual(RV.to_mid_unit("mmol l-1", tg), 1.0)
        self.assertEqual(RV.to_mid_unit("mmol/l", tg), 1.0)
        self.assertAlmostEqual(88.57 * RV.to_mid_unit("mg/dl", tg), 1.0)
        self.assertAlmostEqual(88.57 * RV.to_mid_unit("mg dL-1", tg), 1.0)
        self.assertIsNone(RV.to_mid_unit("mg/dL", {"mid": 5.0, "unit": "mmHg"}))
        self.assertIsNone(RV.to_mid_unit("%", tg))
        self.assertIsNone(RV.to_mid_unit(None, tg))
        self.assertEqual(RV.to_mid_unit("mm Hg", {"mid": 5.0, "unit": "mmHg"}), 1.0)

    def test_a_non_population_subgroup_does_not_beat_the_overall(self):
        short = {**RT, "population": OVERALL["population"], "estimate": 2.0, "ci_low": 1.0,
                 "ci_high": 3.0, "outcome_text": "LBM, studies < 8 weeks"}
        node = {"id": "adult_no_rt", "training": "no_resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[OVERALL, short])],
                          date(2026, 11, 9))
        self.assertEqual(g.result["estimate"], 0.68)

    def test_disputed_trait_the_node_specifies_gives_that_node_no_grade(self):
        # founder 2026-12-12 (nodes.json match_rules.disputed_axis): was 'incomplete'
        rt = copy.deepcopy(RT)
        rt["population"].update(training=None, disputed=["training"])
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[rt])], date(2026, 11, 9))
        self.assertIsNone(g.index)
        self.assertEqual(g.record["letter"], "?")
        self.assertIn("the readers disagree on a trait that defines this group",
                      [why for _, why in g.refused])
        # another review whose population is not disputed still grades the node
        g3 = RV.grade_node("creatine", "lean_body_mass", node,
                           [self.review(results=[rt]), self.review(rid="doi:other", results=[RT])], date(2026, 11, 9))
        self.assertIsNotNone(g3.index)
        # a node that does not specify training is unaffected
        anyone = {"id": "adults", "health": "healthy"}
        g2 = RV.grade_node("creatine", "lean_body_mass", anyone, [self.review(results=[rt])], date(2026, 11, 9))
        self.assertNotIn("indirectness: population",
                         [x[0] for x in g2.record["certainty"]["not_assessed"]])

    def test_unstated_trait_is_direct_but_flagged(self):
        # founder 2026-11-10: a trait the review never states stays 'mixed' (direct), flagged
        node = {"id": "adult_rt_female", "sex": "female", "training": "resistance_training",
                "age": [18, 54], "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[RT])], date(2026, 11, 9))
        self.assertIsNotNone(g.index)
        flag = [f for f in g.record["flags"] if f.startswith("population:")]
        self.assertEqual(len(flag), 1)
        self.assertIn("sex", flag[0])
        self.assertIn("age", flag[0])
        self.assertNotIn("training", flag[0])
        # a node that specifies nothing the review omits carries no such flag
        g2 = RV.grade_node("creatine", "lean_body_mass", {"id": "rt", "training": "resistance_training"},
                           [self.review(results=[RT])], date(2026, 11, 9))
        self.assertFalse([f for f in g2.record["flags"] if f.startswith("population:")])

    def test_combination_and_unconfirmed_subgroups_are_refused_with_reasons(self):
        combo = {**OVERALL, "ingredient_alone": False}
        within = {**RT, "subgroup_split": "within_trial", "interaction_p": 0.20}
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[combo, within])],
                          date(2026, 11, 9))
        self.assertIsNone(g.index)
        # results exist but none is gradable: never labelled like "no evidence" (invariant 8)
        self.assertEqual(g.record["label"], "not_gradable")
        self.assertTrue(g.refused)
        empty = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[])], date(2026, 11, 9))
        self.assertEqual(empty.record["label"], "no_evidence")

    def test_ratio_result_uses_the_outcome_event(self):
        r = {**OVERALL, "outcome_id": "fracture_any", "effect_type": "RR", "convention": None, "unit": None,
             "estimate": 1.06, "ci_low": 0.98, "ci_high": 1.14, "k": 11, "n": 34243, "i2_percent": 0.0,
             "forms": ["cholecalciferol"], "population": {**OVERALL["population"], "training": None}}
        rv = RV.ReviewFacts("doi:10.1001/jamanetworkopen.2019.17789", "Yao 2019", "full_text", "2019-12-31", 0, [r])
        node = {"id": "adult_replete", "age": [18, 54], "nutrient_status": "replete", "health": "healthy"}
        g = RV.grade_node("vitamin_d", "fracture_any", node, [rv], date(2026, 11, 9))
        self.assertEqual((g.record["category"], g.record["letter"]), ("null", "F"))


class DeficiencyAndBorrowedNulls(SignedOutcomes):
    FALLS = {**OVERALL, "outcome_id": "falls", "effect_type": "RR", "convention": None, "unit": None,
             "estimate": 1.01, "ci_low": 0.98, "ci_high": 1.04, "k": 32, "n": 65234, "i2_percent": 10.0,
             "forms": ["cholecalciferol"], "grade": "high",
             "population": {"sex": None, "training": None, "age_min": None, "age_max": None, "age_quote": None,
                            "nutrient_status": None,
                            "health": "mixed", "condition": None}}

    def test_mixed_pool_reads_f_for_replete_but_question_mark_for_deficient(self):
        rv = RV.ReviewFacts("doi:10.1136/bmj-2025-088050", "BMJ 2025", "full_text", "2025-02-19", 1, [self.FALLS])
        replete = {"id": "adult_replete", "age": [18, 54], "nutrient_status": "replete", "health": "healthy"}
        deficient = {**replete, "id": "adult_deficient", "nutrient_status": "deficient"}
        g_r = RV.grade_node("vitamin_d", "falls", replete, [rv], date(2026, 11, 9))
        g_d = RV.grade_node("vitamin_d", "falls", deficient, [rv], date(2026, 11, 9))
        self.assertEqual(g_r.record["letter"], "F")
        self.assertEqual(g_d.record["letter"], "?")
        self.assertTrue(any("borrowed" in f for f in g_d.record["flags"]))

    def test_a_borrowed_benefit_is_still_graded(self):
        from v3 import grade as G
        from v3.certainty import Evidence
        r = G.grade(G.GradeInput("lean_body_mass", "natural", 1.4, (1.1, 1.7),
                                 evidence=Evidence(k=5, total_n=1000, i2=0.1, rob_high_weight_share=0.0,
                                                   population_match="disjoint")))
        self.assertEqual((r.category, r.letter), ("large", "A"))      # -1 to Moderate, Large -> A


class RunEndToEnd(SignedOutcomes):
    RECORD = {"doi": "10.1016/j.nut.2022.111791", "pmid": "35986981", "pmcid": None,
              "title": "Influence of age, sex, and type of exercise on the efficacy of creatine ...",
              "abstract": "<h4>Abstract</h4>" + TEXT}

    def stub_call(self, agent, payload):
        if agent in ("V3S", "V3SR"):
            return {"include": True, "reason": "sr_ma_of_rcts", "outcome_ids": ["lean_body_mass"],
                    "evidence_span": "meta-analyze"}, {}
        if agent in ("V3F", "V3FR"):
            return copy.deepcopy(FACTS), {}
        if agent == "V3A":
            return copy.deepcopy(AMSTAR_ALL_YES), {}
        if agent in ("V3P", "V3PR"):      # M4: no per-trial table, no GRADE risk-of-bias call
            return {"results": [{"result_id": r["result_id"], "table_found": False, "rows": [],
                                 "grade_rob": None, "grade_rob_quote": None, "value_type": None,
                                 "value_type_quote": None} for r in payload["results"]]}, {}
        raise AssertionError(agent)

    def test_full_run_writes_a_report_and_demo_does_not(self):
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        # vitamin C run 20261212_150640 read a retracted review (Europe PMC types, 2026-12-12)
        retracted = {"doi": "10.1155/2018/1837634", "pmid": "30069463", "title": "Extra Dose of Vitamin C ...",
                     "pub_types": ["Meta-Analysis", "Retracted Publication", "review-article"]}
        notice = {"doi": "10.1155/2023/9848057", "pmid": "37078007", "title": "Retracted: Extra Dose ...",
                  "pub_types": ["Retraction of Publication", "Retraction Notice"]}
        with mock.patch.object(retrieve, "discover",
                               return_value=[dict(self.RECORD), retracted, notice]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--demo", "--as-of", "2026-11-09"], call=self.stub_call), 0)
            self.assertEqual(list(out.iterdir()), [])
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-09"], call=self.stub_call), 0)
        files = sorted(p.name for p in out.iterdir())
        self.assertEqual(len(files), 2)
        data = json.loads((out / files[0]).read_text())
        self.assertEqual(data["census"]["results_kept"], 2)
        self.assertEqual((data["census"]["found"], data["census"]["retracted"]), (1, 2))
        self.assertEqual([r["id"] for r in data["retracted_not_read"]],
                         ["doi:10.1155/2018/1837634", "doi:10.1155/2023/9848057"])
        self.assertIn("+2 retracted", (out / files[1]).read_text())
        letters = {(g["outcome"], g["node"]): g["record"]["letter"] for g in data["grades"]}
        self.assertEqual(letters[("lean_body_mass", "adult_rt_male")], "A")
        self.assertIn("**A**", (out / files[1]).read_text())

    def test_failed_fetch_writes_a_partial_report(self):
        # Founder 2026-11-19: after the retry rounds, the report is written anyway,
        # marked partial, with the errors listed and the grades they could change flagged.
        from v3 import primitives as P
        from v3_extract import retrieve, run
        out, waits = Path(tempfile.mkdtemp()), []
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.RECORD)]), \
                mock.patch.object(retrieve, "text", side_effect=P.SourceError("http 503 for PMC1")), \
                mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", waits.append):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-09"], call=self.stub_call), 1)
        self.assertEqual(waits, [run.RETRY_WAIT_S] * run.RETRY_ROUNDS)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["status"], "partial")
        self.assertEqual(data["errors"][0]["kind"], "text fetch failed")
        self.assertEqual(data["errors"][0]["outcomes"], ["lean_body_mass"])
        lbm = [g for g in data["grades"] if g["outcome"] == "lean_body_mass"]
        self.assertTrue(lbm and all(g["partial"] for g in lbm))
        summary = next(p for p in out.iterdir() if p.name.endswith("_summary.md")).read_text()
        self.assertIn("PARTIAL RUN. The following errors occurred", summary)
        self.assertIn("http 503 for PMC1", summary)

    def test_a_fetch_that_recovers_on_the_retry_round_gives_a_full_report(self):
        from v3 import primitives as P
        from v3_extract import retrieve, run
        out, n = Path(tempfile.mkdtemp()), {"calls": 0}

        def flaky(record):
            n["calls"] += 1
            if n["calls"] == 1:
                raise P.SourceError("fulltext transport error: The read operation timed out")
            return TEXT, "full_text"
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.RECORD)]), \
                mock.patch.object(retrieve, "text", side_effect=flaky), \
                mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", lambda s: None):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-09"], call=self.stub_call), 0)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual((data["status"], data["errors"], data["census"]["read"]), ("draft", [], 1))


class RunFailures(RunEndToEnd):
    """The first full creatine run (2026-11-10): a usage limit mid-run made every later
    fact call fail, and the run kept marching. It must wait; any failed call blocks the report."""

    def setUp(self):
        super().setUp()
        from v3_extract import agents
        agents.FAILURES.clear()

    def run_with(self, call, records=None):
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        with mock.patch.object(retrieve, "discover", return_value=records or [dict(self.RECORD)]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out), \
                mock.patch("bsproof.worker_quota.QUOTA_WAIT_S", 0), mock.patch("time.sleep"), \
                mock.patch.object(run, "_sleep", lambda s: None):
            code = run.main(["creatine", "--as-of", "2026-11-09"], call=call)
        return code, out

    def test_usage_limit_waits_and_retries_the_same_step(self):
        hits = {"n": 0}

        def limited(agent, payload):
            if agent == "V3FR" and hits["n"] == 0:
                hits["n"] += 1
                return None, {"error": "You've hit your weekly limit · resets 6am"}
            return self.stub_call(agent, payload)
        code, out = self.run_with(limited)
        self.assertEqual(code, 0)
        self.assertEqual(len(list(out.iterdir())), 2)

    def test_a_failed_call_gives_a_partial_report(self):
        def broken(agent, payload):
            if agent == "V3F":
                return None, {"error": "timeout after 180s (attempt 2)"}
            return self.stub_call(agent, payload)
        code, out = self.run_with(broken)
        self.assertEqual(code, 1)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["status"], "partial")
        self.assertEqual((data["errors"][0]["kind"], data["errors"][0]["error"]), ("model call failed", "V3F"))
        self.assertEqual(data["facts"], [])            # a review with a failed reader never enters a grade

    def test_cochrane_never_reaches_a_model(self):
        seen = []

        def spy(agent, payload):
            seen.append(json.dumps(payload))
            return self.stub_call(agent, payload)
        cochrane = {**self.RECORD, "doi": "10.1002/14651858.CD004760.pub4", "title": "Cochrane review X"}
        code, out = self.run_with(spy, records=[dict(self.RECORD), cochrane])
        self.assertEqual(code, 0)
        self.assertFalse(any("Cochrane review X" in p for p in seen))
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["cochrane_cited_not_ingested"][0]["title"], "Cochrane review X")


class GradingBlockedUntilSigned(unittest.TestCase):
    def test_unsigned_outcomes_block_grading(self):
        from v3_extract import run
        tmp = Path(tempfile.mkdtemp())
        for f in vocab.VOCAB_DIR.glob("*.json"):
            shutil.copy(f, tmp / f.name)
        p = tmp / "outcomes.json"
        d = json.loads(p.read_text())
        it = d["items"]["lean_body_mass"]
        for k in ("signed_by", "signed_on", "signed_value"):
            it.pop(k, None)
        it["status"] = "proposal"
        p.write_text(json.dumps(d))
        with mock.patch.object(vocab, "VOCAB_DIR", tmp):
            rules.clear_cache()
            try:
                self.assertEqual(run.grading_ready("creatine"), ["outcomes.json lean_body_mass"])
            finally:
                rules.clear_cache()
        self.assertEqual(run.grading_ready("creatine"), [])


class Retrieval(unittest.TestCase):
    def test_query_and_plain_abstract(self):
        from v3_extract import retrieve
        q = retrieve.query("vitamin_d", ("fracture",))
        self.assertIn('TITLE:"vitamin d"', q)
        self.assertIn('AND (TITLE:"fracture" OR ABSTRACT:"fracture" OR TITLE:"fractures" OR '
                      'ABSTRACT:"fractures")', q)                            # terms narrow, never widen
        self.assertNotIn('"fracturess"', retrieve.query("vitamin_d", ("fractures",)))   # plurals (Jolliffe 2025)
        self.assertIn('NOT TITLE:"creatine kinase"', retrieve.query("creatine"))
        # DECISIONS O6: omega-3 reviews titled "fish oil" or "n-3 fatty acids" are found too
        q3 = retrieve.query("omega_3", ("triglyceride",))
        self.assertTrue(q3.startswith('((TITLE:"omega 3" OR TITLE:"omega-3" OR TITLE:"fish oil"'))
        self.assertIn('TITLE:"n-3 fatty acids"', q3)
        self.assertTrue(retrieve.query("creatine").startswith('(TITLE:"creatine" NOT'))
        self.assertIn("meta-analysis", q)
        self.assertEqual(retrieve.plain("<h4>Background</h4>Creatine <i>is</i> safe."), "Background Creatine is safe.")

    def test_xml_failure_is_no_text_only_for_a_confirmed_non_open_access_record(self):
        # Measured 2026-11-13: Europe PMC answers 500 (not 404) for isOpenAccess = N.
        from unittest import mock
        from v3 import primitives as P
        from v3_extract import retrieve
        rec = {"pmcid": "PMC5820727", "abstract": "Vitamin D and fractures.", "open_access": "N"}
        err = P.SourceError("http 500 for PMC5820727", status=500)
        with mock.patch.object(P, "fetch_xml", side_effect=err), \
                mock.patch.object(P, "best_text", return_value=("", "abstract_only")) as ladder:
            self.assertEqual(retrieve.text(rec), ("[ABSTRACT]\nVitamin D and fractures.", "abstract_only"))
            ladder.assert_called_once()              # the free-copy ladder is still tried,
            self.assertIsNone(ladder.call_args[0][0]["pmcid"])   # without asking Europe PMC again
            for other in ({**rec, "open_access": "Y"}, {**rec, "open_access": None}):
                with self.assertRaises(P.SourceError):
                    retrieve.text(other)
        # 2026-11-19: the same records answered 503 / timed out (5 of 5): for a record
        # flagged not open access any XML failure is "no open XML", after one attempt.
        for err in (P.SourceError("http 503 for PMC5820727", status=503),
                    P.SourceError("fulltext transport error for PMC6745813: The read operation timed out")):
            with mock.patch.object(P, "fetch_xml", side_effect=err) as fx, \
                    mock.patch.object(P, "best_text", return_value=("", "abstract_only")):
                self.assertEqual(retrieve.text(rec)[1], "abstract_only")
                self.assertEqual(fx.call_args.kwargs, {"retries": 1})
                with self.assertRaises(P.SourceError):
                    retrieve.text({**rec, "open_access": "Y"})

    def test_a_full_text_once_read_is_pinned_an_abstract_never(self):
        # Measured 2026-11-23: one review flipped full text -> abstract between two
        # cache-only runs (Europe PMC listed its free PDF link once, not the next time).
        from unittest import mock
        from v3 import primitives as P
        from v3_extract import retrieve
        tmp = Path(tempfile.mkdtemp())
        rec = {"doi": "10.1/pin", "pmcid": "PMC1", "abstract": "A.", "open_access": "N"}
        err = P.SourceError("http 500 for PMC1", status=500)
        with mock.patch.object(P, "CACHE_DIR", tmp):
            with mock.patch.object(P, "fetch_xml", side_effect=err), \
                    mock.patch.object(P, "best_text", return_value=("", "abstract_only")):
                self.assertEqual(retrieve.text(rec)[1], "abstract_only")
            self.assertEqual(list(tmp.iterdir()), [])                     # an abstract is not pinned
            with mock.patch.object(P, "fetch_xml", side_effect=err), \
                    mock.patch.object(P, "best_text", return_value=("Body.", "full_text")):
                first = retrieve.text(rec)
            self.assertEqual(first, ("[ABSTRACT]\nA.\n\nBody.", "full_text"))
            with mock.patch.object(P, "fetch_xml", side_effect=err), \
                    mock.patch.object(P, "best_text", return_value=("", "abstract_only")) as ladder:
                self.assertEqual(retrieve.text(rec), first)                 # the pin, not a fresh read
                ladder.assert_not_called()
            # a trial's sections are a different pin from a review's
            with mock.patch.object(P, "fetch_xml", side_effect=err), \
                    mock.patch.object(P, "best_text", return_value=("", "abstract_only")):
                self.assertEqual(retrieve.text(rec, sections=("methods",))[1], "abstract_only")


class CallBudget(unittest.TestCase):
    def test_review_readers_get_their_own_cap_others_keep_the_default(self):
        from bsproof import claude_adapter as ca
        for agent in ("V3F", "V3FR", "V3A"):
            self.assertGreaterEqual(ca.max_budget_usd(agent), 3.0)   # > 3x the $0.89 measured
        self.assertEqual(ca.max_budget_usd("V3S"), ca.MAX_BUDGET_USD)
        self.assertEqual(ca.max_budget_usd("S5N"), ca.MAX_BUDGET_USD)

    def test_review_readers_get_a_longer_timeout(self):
        from bsproof import claude_adapter as ca
        for agent in ("V3F", "V3FR", "V3A"):
            self.assertGreaterEqual(ca.timeout_s(agent), 600)   # V3FR timed out at 180 s (2026-11-10)
        self.assertEqual(ca.timeout_s("S5N"), 180)


if __name__ == "__main__":
    unittest.main()


class ConnectionLostWaits(unittest.TestCase):
    """2026-11-19 vitamin D run: a ~3 min network outage failed 14 reader calls in
    seconds and the run wrote no report. A lost connection now pauses and retries."""
    MSG = ("API Error: Unable to connect to API: Self-signed certificate detected "
           "(DEPTH_ZERO_SELF_SIGNED_CERT)")

    def setUp(self):
        from v3_extract import agents, run
        self.agents, self.run = agents, run
        self.agents.FAILURES.clear()
        self.run._WAITED = 0

    def test_unreachable_api_raises_connection_lost(self):
        with self.assertRaises(self.agents.ConnectionLost):
            self.agents._call(lambda a, p: (None, {"error": self.MSG}), "V3F", {})
        self.assertFalse(self.agents.connection_signal("readers disagree on k"))

    def test_step_is_retried_after_a_wait(self):
        calls, waits = [], []

        def step():
            calls.append(1)
            if len(calls) < 3:
                return self.agents._call(lambda a, p: (None, {"error": self.MSG}), "V3F", {})
            return "done"
        self.assertEqual(self.run._with_quota(step, sleep=waits.append), "done")
        self.assertEqual(waits, [self.run.NETWORK_WAIT_S] * 2)
        self.assertEqual(self.agents.FAILURES, [])     # waited-out failures are not counted

    def test_gives_up_after_the_total_wait(self):
        from bsproof.worker_quota import QUOTA_MAX_WAIT_S
        self.run._WAITED = QUOTA_MAX_WAIT_S
        with self.assertRaises(SystemExit):
            self.run._with_quota(
                lambda: self.agents._call(lambda a, p: (None, {"error": self.MSG}), "V3F", {}),
                sleep=lambda s: None)
