"""M4 stage 4: newer trials -- reading checks, reconcile, RoB 2 from two readers, and the
run phase end to end (docs/V3.md §12). Hand-entered inputs; no network, no model."""
import copy
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

from tests.test_v3_reviews import RunEndToEnd, SignedOutcomes
from v3 import reviews as RV
from v3 import trial_read as TR


def set_rule(vocab_dir, key, value):
    """Change one signed rule in a test's temporary vocabulary copy."""
    from v3 import rules
    p = Path(vocab_dir) / "rules.json"
    d = json.loads(p.read_text())
    d["items"][key].update(value=value, signed_value=value)
    p.write_text(json.dumps(d))
    rules.clear_cache()

TRIAL_TEXT = (
    "[ABSTRACT] Twenty resistance-trained men aged 20-30 years were randomised to creatine or placebo. "
    "[METHODS] This was a double-blind, placebo-controlled, parallel-group trial (NCT01234567). "
    "Allocation used a computer-generated random sequence. Sealed opaque envelopes were prepared by a "
    "third party. Both groups followed the same resistance-training programme. Participants and staff were "
    "blinded to group allocation. All randomised participants were analysed. The trial was registered "
    "with a prespecified analysis plan. DXA technicians were blinded. "
    "[RESULTS] Baseline characteristics did not differ between groups. All 20 participants completed the trial. "
    "Lean mass after 8 weeks | Creatine (n = 10) | Placebo (n = 10)\n"
    "DXA lean mass (kg) | 64.1 ± 5.2 | 61.9 ± 4.8\n"
    "Bench press 1RM (kg) | 102.3 ± 12.0 | 98.1 ± 11.4")

LBM = {"outcome_id": "lean_body_mass", "measure": "DXA lean mass", "primary": True, "value_type": "final",
       "unit": "kg", "supplement": {"mean": 64.1, "sd": 5.2, "se": None, "n": 10, "events": None},
       "control": {"mean": 61.9, "sd": 4.8, "se": None, "n": 10, "events": None},
       "quote": "DXA lean mass (kg) | 64.1 ± 5.2 | 61.9 ± 4.8",
       "n_quote": "Lean mass after 8 weeks | Creatine (n = 10) | Placebo (n = 10)"}
POP = {"sex": "male", "training": "resistance_training", "age_min": 20, "age_max": 30, "age_mean": None,
       "age_quote": "aged 20-30 years", "nutrient_status": None, "health": "healthy", "condition": None}
FACTS = {"design": "parallel", "design_quote": "parallel-group trial", "registry_id": "NCT01234567",
         "ingredient_alone": True, "arms_quote": "creatine or placebo", "population_text": "trained men",
         **POP, "results": [LBM]}


def ans(q, a, quote=None):
    return {"q": q, "answer": a, "quote": quote}


ROB_LOW = {"trial": [ans("1.1", "Y", "computer-generated random sequence"),
                     ans("1.2", "Y", "Sealed opaque envelopes were prepared by a third party"),
                     ans("1.3", "N", "Baseline characteristics did not differ between groups"),
                     ans("2.1", "N", "Participants and staff were blinded to group allocation"),
                     ans("2.2", "N", "Participants and staff were blinded to group allocation"),
                     ans("2.3", None), ans("2.4", None), ans("2.5", None),
                     ans("2.6", "Y", "All randomised participants were analysed"), ans("2.7", None)],
           "outcomes": [{"outcome_id": "lean_body_mass", "answers": [
               ans("3.1", "Y", "All 20 participants completed the trial"), ans("3.2", None), ans("3.3", None),
               ans("3.4", None), ans("4.1", "N", "DXA technicians were blinded"),
               ans("4.2", "N", "DXA technicians were blinded"), ans("4.3", "N", "DXA technicians were blinded"),
               ans("4.4", None), ans("4.5", None),
               ans("5.1", "Y", "registered with a prespecified analysis plan"), ans("5.2", "PN"),
               ans("5.3", "PN")]}]}

RECORD = {"id": "pmid:40000001", "pmid": "40000001", "doi": None, "pmcid": "PMC1",
          "title": "Creatine and lean mass in trained men: a randomised trial", "first_author": "Smith J",
          "year": 2024, "published": "2024-03-01", "registration_id": None,
          "abstract_plain": "Twenty resistance-trained men", "found_for": ["lean_body_mass"]}


class VerifyAndReconcile(unittest.TestCase):
    def test_numbers_must_be_in_the_quote_and_n_in_the_n_quote(self):
        self.assertEqual(TR.verify_result(LBM, TRIAL_TEXT), [])
        bad = copy.deepcopy(LBM)
        bad["supplement"]["sd"] = 5.3
        self.assertIn("supplement sd 5.3 not in the quote", TR.verify_result(bad, TRIAL_TEXT))
        no_n = {**copy.deepcopy(LBM), "n_quote": None}
        self.assertTrue(any("n 10 not in" in w for w in TR.verify_result(no_n, TRIAL_TEXT)))
        self.assertEqual(TR.verify_result({**LBM, "quote": "DXA lean mass 64.1"}, TRIAL_TEXT),
                         ["quote not found in the trial text"])

    def test_a_result_is_kept_only_when_both_readers_copy_the_same_numbers(self):
        kept, _ = TR.agreed_results([LBM], [copy.deepcopy(LBM)], TRIAL_TEXT)
        self.assertEqual(len(kept), 1)
        other = copy.deepcopy(LBM)
        other["control"]["mean"] = 64.1          # a misread: still in the quote, but not what reader 1 copied
        kept, notes = TR.agreed_results([LBM], [other], TRIAL_TEXT)
        self.assertEqual(kept, [])
        self.assertTrue(any("second reader did not copy the same numbers" in n for n in notes))

    def test_one_result_per_outcome_primary_first(self):
        second = {**copy.deepcopy(LBM), "measure": "BIA lean mass", "primary": None}
        kept, _ = TR.agreed_results([second, LBM], [copy.deepcopy(second), copy.deepcopy(LBM)], TRIAL_TEXT)
        self.assertEqual([r["measure"] for r in kept], ["DXA lean mass"])

    def test_a_standard_error_becomes_an_sd_in_code(self):
        arm = TR._usable_arm({"mean": 1.0, "sd": None, "se": 2.0, "n": 16})
        self.assertEqual((arm["sd"], arm["sd_from_se"]), (8.0, True))


class Rob2FromTwoReaders(unittest.TestCase):
    def test_agreeing_readers_give_low(self):
        r = TR.rob(ROB_LOW, copy.deepcopy(ROB_LOW), "lean_body_mass", TRIAL_TEXT)
        self.assertEqual(r["overall"], "low")
        self.assertEqual(set(r["domains"].values()), {"low"})

    def test_a_domain_the_readers_judge_differently_is_unknown(self):
        other = copy.deepcopy(ROB_LOW)
        other["trial"][1] = ans("1.2", "NI")    # concealment not reported -> domain 1 some concerns
        r = TR.rob(ROB_LOW, other, "lean_body_mass", TRIAL_TEXT)
        self.assertIsNone(r["domains"][1])
        self.assertEqual(r["disputed"], [1])
        self.assertIsNone(r["overall"])          # never Low with an unknown domain

    def test_a_yes_without_a_quote_in_the_text_is_dropped(self):
        a, notes = TR._answers({"trial": [ans("1.1", "Y", "a quote that is not there")]}, "x", TRIAL_TEXT)
        self.assertIsNone(a["1.1"])
        self.assertTrue(notes)

    def test_a_quote_of_two_passages_joined_by_an_ellipsis_counts(self):
        ok = "computer-generated random sequence ... Sealed opaque envelopes were prepared by a third party"
        a, _ = TR._answers({"trial": [ans("1.1", "Y", ok)]}, "x", TRIAL_TEXT)
        self.assertEqual(a["1.1"], "Y")
        bad = "computer-generated random sequence ... envelopes prepared by the PI"
        a, _ = TR._answers({"trial": [ans("1.1", "Y", bad)]}, "x", TRIAL_TEXT)
        self.assertIsNone(a["1.1"])

    def test_a_reader_that_did_not_run_leaves_rob_unknown(self):
        self.assertIsNone(TR.rob(ROB_LOW, None, "lean_body_mass", TRIAL_TEXT)["overall"])


class TrialsIntoGrades(SignedOutcomes):
    NODE = {"id": "adult_rt_male", "sex": "male", "training": "resistance_training", "age": [18, 54],
            "health": "healthy"}

    def review(self):
        from tests.test_v3_reviews import OVERALL, RT
        return RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0,
                              [OVERALL, RT])

    def records(self, facts=FACTS, rob=ROB_LOW):
        recs, _ = TR.trial_records(RECORD, facts, copy.deepcopy(facts), TRIAL_TEXT, "full_text",
                                   rob, copy.deepcopy(rob), {"lean_body_mass"})
        return recs

    def test_record_carries_effect_inputs_and_rob(self):
        (rec,) = self.records()
        # rules.json rob2.v3_reads_in_grades = false (founder 2026-11-21): recorded, not graded
        self.assertEqual((rec["outcome_id"], rec["rob_v3"], rec["rob_overall"], rec["author_year"]),
                         ("lean_body_mass", "low", None, "smith 2024"))
        self.assertEqual(rec["population"]["sex"], "male")
        set_rule(self.tmp, "rob2.v3_reads_in_grades", True)
        (rec,) = self.records()
        self.assertEqual(rec["rob_overall"], "low")

    def test_a_large_contradicting_trial_with_unvalidated_rob_is_flagged_not_an_override(self):
        # 10 000 participants vs a review of 1 000; +2.2 kg with a narrow CI excludes the review's +1.10
        from tests.test_v3_reviews import OVERALL, RT
        rv = RV.ReviewFacts("doi:10.1016/j.nut.2022.111791", "Delpino 2022", "full_text", "2022-05-31", 0,
                            [OVERALL, {**RT, "n": 1000}])
        recs = [{**r, "supplement": {**r["supplement"], "n": 5000}, "control": {**r["control"], "n": 5000}}
                for r in self.records()]
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [rv], date(2026, 11, 20), recs)
        self.assertEqual(g.trials["override"], [])
        self.assertNotEqual(g.record["status"], "human_review")
        self.assertTrue(any("RoB 2 not validated" in f for f in g.record["flags"]))

    def test_without_a_review_table_the_trial_is_flagged_not_pooled(self):
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review()], date(2026, 11, 20),
                          self.records())
        self.assertEqual(g.trials["newer_trials"], "not_incorporated")
        self.assertEqual((g.trials["not_incorporated"], g.trials["direction"]), (1, "+"))
        self.assertTrue(any("1 newer trial(s) not incorporated" in f for f in g.record["flags"]))
        self.assertFalse(any("trial layer not run" in n for n in g.notes))
        self.assertEqual(g.result["estimate"], 1.10)       # the review's estimate is kept

    def test_trials_outside_the_node_or_unusable_are_not_counted(self):
        women = copy.deepcopy(FACTS)
        women["sex"] = "female"
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review()], date(2026, 11, 20),
                          self.records(women))
        self.assertEqual(g.trials["newer_trials"], "none")
        cross = {**copy.deepcopy(FACTS), "design": "crossover"}
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review()], date(2026, 11, 20),
                          self.records(cross))
        self.assertEqual(g.trials["newer_trials"], "none")
        self.assertIn("crossover", g.trials["not_usable"][0][1])

    def test_a_dose_comparison_is_not_pooled(self):
        # gold set 2026-11-21: single dose vs daily dose of vitamin D (doi:10.1186/s12902-018-0277-8)
        dose = {**copy.deepcopy(FACTS), "control_gets_ingredient": True}
        recs, _ = TR.trial_records(RECORD, dose, {**copy.deepcopy(FACTS), "control_gets_ingredient": False},
                                   TRIAL_TEXT, "full_text", ROB_LOW, copy.deepcopy(ROB_LOW), {"lean_body_mass"})
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review()], date(2026, 11, 20), recs)
        self.assertEqual(g.trials["newer_trials"], "none")
        self.assertIn("dose comparison", g.trials["not_usable"][0][1])

    def test_a_trial_published_before_the_search_date_is_not_newer(self):
        old = [{**r, "published": "2021-01-01"} for r in self.records()]
        g = RV.grade_node("creatine", "lean_body_mass", self.NODE, [self.review()], date(2026, 11, 20), old)
        self.assertEqual(g.trials["newer_trials"], "none")


class TrialPhaseEndToEnd(SignedOutcomes):
    def stub(self, agent, payload):
        if agent in ("V3TS", "V3TSR"):
            return {"include": True, "reason": "rct_of_ingredient", "outcome_ids": ["lean_body_mass"],
                    "evidence_span": "randomised"}, {}
        if agent in ("V3TF", "V3TFR"):
            return copy.deepcopy(FACTS), {}
        if agent in ("V3RB", "V3RBR"):
            return copy.deepcopy(ROB_LOW), {}
        return RunEndToEnd.stub_call(self, agent, payload)

    def run_main(self, call, argv=()):
        from tests.test_v3_reviews import TEXT
        from v3_extract import retrieve, run
        from v3_extract import trials as trials_src
        out = Path(tempfile.mkdtemp())
        with mock.patch.object(retrieve, "discover", return_value=[dict(RunEndToEnd.RECORD)]), \
                mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                mock.patch.object(trials_src, "discover", return_value=[dict(RECORD)]) as disc, \
                mock.patch.object(trials_src, "text", return_value=(TRIAL_TEXT, "full_text")), \
                mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", lambda s: None):
            code = run.main(["creatine", "--as-of", "2026-11-20", *argv], call=call)
        return code, out, disc

    def test_newer_trial_is_found_read_and_reported(self):
        code, out, disc = self.run_main(self.stub)
        self.assertEqual(code, 0)
        self.assertEqual(disc.call_args[0][1], {"lean_body_mass": "2022-05-31"})   # the index search date
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        c = data["census"]
        self.assertEqual((c["trials_found"], c["trials_included"], c["trials_read"], c["trials_with_results"]),
                         (1, 1, 1, 1))
        g = next(g for g in data["grades"] if (g["outcome"], g["node"]) == ("lean_body_mass", "adult_rt_male"))
        self.assertEqual(g["trials"]["newer_trials"], "not_incorporated")
        self.assertEqual([r["outcome_id"] for r in data["trials"]["records"]], ["lean_body_mass"])
        summary = next(p for p in out.iterdir() if p.name.endswith("_summary.md")).read_text()
        self.assertIn("1 not incorporated (+)", summary)
        self.assertIn("Newer trials (after the index reviews' search dates): found 1", summary)

    def test_no_trials_flag_skips_the_phase(self):
        code, out, disc = self.run_main(self.stub, ["--no-trials"])
        self.assertEqual(code, 0)
        disc.assert_not_called()
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertIsNone(data["trials"])
        self.assertTrue(any("trial layer not run" in n for g in data["grades"] for n in g["notes"]))

    def test_a_failed_trial_read_makes_the_run_partial(self):
        from v3_extract import agents

        def failing(agent, payload):
            if agent == "V3RBR":
                return None, {"error": "schema violation"}
            return self.stub(agent, payload)
        agents.FAILURES.clear()
        code, out, _ = self.run_main(failing)
        agents.FAILURES.clear()
        self.assertEqual(code, 1)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual(data["status"], "partial")
        self.assertEqual(data["errors"][0]["kind"], "trial model call failed")

    def test_a_failed_trial_search_makes_the_run_partial_not_a_crash(self):
        from v3 import primitives as P
        from v3_extract import trials as trials_src
        with mock.patch.object(trials_src, "discover", side_effect=P.SourceError("http 503")):
            from tests.test_v3_reviews import TEXT
            from v3_extract import retrieve, run
            out = Path(tempfile.mkdtemp())
            with mock.patch.object(retrieve, "discover", return_value=[dict(RunEndToEnd.RECORD)]), \
                    mock.patch.object(retrieve, "text", return_value=(TEXT, "full_text")), \
                    mock.patch.object(run, "OUT", out), mock.patch.object(run, "_sleep", lambda s: None):
                self.assertEqual(run.main(["creatine", "--as-of", "2026-11-20"], call=self.stub), 1)
        data = json.loads(next(p for p in out.iterdir() if p.suffix == ".json").read_text())
        self.assertEqual((data["status"], data["errors"][0]["kind"]), ("partial", "trial search failed"))
        self.assertTrue(any("trial layer not run" in n for g in data["grades"] for n in g["notes"]))


class SchemaShape(unittest.TestCase):
    def test_no_v3_reader_on_opus_has_a_top_level_object(self):
        # Measured 2026-11-20 (creatine demo): V3TFR (Opus) broke its tool call at the
        # nested top-level `population` object on 3 of 3 attempts ('<parameter name="sex">'
        # inside the JSON -> error_max_turns). Objects inside array items work (V3F).
        from bsproof import claude_adapter as A
        for agent, (tier, schema_f, _) in A.AGENTS.items():
            if not agent.startswith("V3") or tier != "R":
                continue
            props = json.loads((A.SCHEMAS / schema_f).read_text())["properties"]
            nested = [k for k, v in props.items() if "object" in (v.get("type") if isinstance(v.get("type"), list)
                                                                   else [v.get("type")])]
            self.assertEqual(nested, [], f"{agent}: top-level object field(s) {nested}")


if __name__ == "__main__":
    unittest.main()
