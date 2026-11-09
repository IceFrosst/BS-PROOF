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
from v3 import rules, vocab

# A review text built from Delpino 2022's abstract (verified 2026-11-09, PMID 35986981).
TEXT = ("[ABSTRACT] Based on PRISMA guidelines, we searched ... (PROSPERO register: CRD42020207122) "
        "until May 2022. Thirty-five studies were included, with 1192 participants. Overall (i.e., inclusion "
        "of all studies with and without exercise training interventions) revealed that creatine increased "
        "LBM by 0.68 kg (95% confidence interval [CI], 0.26-1.11). Subanalyses revealed greater gains in LBM "
        "when creatine was combined with resistance training (mean difference [MD], 1.10 kg; 95% CI, "
        "0.56–1.65), regardless of age.")

OVERALL = {"outcome_id": "lean_body_mass", "outcome_text": "LBM", "measure": None, "population_text": "adults",
           "population": {"sex": None, "training": "mixed", "age_band": None, "nutrient_status": None,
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

    def test_missing_or_disagreeing_reading_refused(self):
        other = copy.deepcopy(OVERALL)
        other["population"]["training"] = "resistance_training"
        kept, refused = RV.reconcile([OVERALL, RT], [other])
        self.assertEqual(kept, [])
        self.assertTrue(any("population.training" in why for _, why in refused))
        self.assertTrue(any("did not report" in why for _, why in refused))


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
        rules.clear_cache()

    def tearDown(self):
        self.patch.stop()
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

    def test_no_rt_node_borrows_with_a_downgrade(self):
        node = {"id": "adult_no_rt", "training": "no_resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review()], date(2026, 11, 9))
        self.assertEqual(g.result["estimate"], 0.68)          # only the mixed overall contains this node
        self.assertEqual(g.record["letter"], "C")

    def test_combination_and_unconfirmed_subgroups_are_refused_with_reasons(self):
        combo = {**OVERALL, "ingredient_alone": False}
        within = {**RT, "subgroup_split": "within_trial", "interaction_p": 0.20}
        node = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "health": "healthy"}
        g = RV.grade_node("creatine", "lean_body_mass", node, [self.review(results=[combo, within])],
                          date(2026, 11, 9))
        self.assertIsNone(g.index)
        self.assertEqual(g.record["label"], "no_evidence")
        self.assertTrue(g.refused)

    def test_ratio_result_uses_the_outcome_event(self):
        r = {**OVERALL, "outcome_id": "fracture_any", "effect_type": "RR", "convention": None, "unit": None,
             "estimate": 1.06, "ci_low": 0.98, "ci_high": 1.14, "k": 11, "n": 34243, "i2_percent": 0.0,
             "forms": ["cholecalciferol"], "population": {**OVERALL["population"], "training": None}}
        rv = RV.ReviewFacts("doi:10.1001/jamanetworkopen.2019.17789", "Yao 2019", "full_text", "2019-12-31", 0, [r])
        node = {"id": "adult_replete", "age_band": "adult_18_54", "nutrient_status": "replete", "health": "healthy"}
        g = RV.grade_node("vitamin_d", "fracture_any", node, [rv], date(2026, 11, 9))
        self.assertEqual((g.record["category"], g.record["letter"]), ("null", "F"))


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
        raise AssertionError(agent)

    def test_full_run_writes_a_report_and_demo_does_not(self):
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.RECORD)]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--demo", "--as-of", "2026-11-09"], call=self.stub_call), 0)
            self.assertEqual(list(out.iterdir()), [])
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-09"], call=self.stub_call), 0)
        files = sorted(p.name for p in out.iterdir())
        self.assertEqual(len(files), 2)
        data = json.loads((out / files[0]).read_text())
        self.assertEqual(data["census"]["results_kept"], 2)
        letters = {(g["outcome"], g["node"]): g["record"]["letter"] for g in data["grades"]}
        self.assertEqual(letters[("lean_body_mass", "adult_rt_male")], "A")
        self.assertIn("**A**", (out / files[1]).read_text())

    def test_failed_fetch_writes_no_report(self):
        from v3 import primitives as P
        from v3_extract import retrieve, run
        out = Path(tempfile.mkdtemp())
        with mock.patch.object(retrieve, "discover", return_value=[dict(self.RECORD)]), \
                mock.patch.object(retrieve, "text", side_effect=P.SourceError("http 500")), \
                mock.patch.object(run, "OUT", out):
            self.assertEqual(run.main(["creatine", "--as-of", "2026-11-09"], call=self.stub_call), 1)
        self.assertEqual(list(out.iterdir()), [])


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
        self.assertIn('AND (TITLE:"fracture" OR ABSTRACT:"fracture")', q)   # terms narrow, never widen
        self.assertIn('NOT TITLE:"creatine kinase"', retrieve.query("creatine"))
        self.assertIn("meta-analysis", q)
        self.assertEqual(retrieve.plain("<h4>Background</h4>Creatine <i>is</i> safe."), "Background Creatine is safe.")


if __name__ == "__main__":
    unittest.main()
