"""Table-driven, offline contracts for universal negative-effect handling."""
import json
import unittest
from pathlib import Path

from pipeline.dose import _s7_for_claim
from pipeline.eligibility import _ineligible


class UniversalNegativeRepairTests(unittest.TestCase):
    def setUp(self):
        self.s3 = {
            "arms": [
                {"label": "Creatine", "target_ingredient_presence": "yes",
                 "role": "administered", "active_cointerventions": []},
                {"label": "Placebo", "target_ingredient_presence": "no",
                 "role": "administered", "active_cointerventions": []},
            ]
        }

    def test_arm_keyed_s7_joins_to_named_target(self):
        s7 = {"arms": [
            {"label": "Placebo", "compound_dose_mg": None},
            {"label": "Creatine", "compound_dose_mg": 5000},
        ]}
        row = _s7_for_claim(s7, {"ingredient_arm": "Creatine"}, self.s3)
        self.assertEqual(row["label"], "Creatine")
        self.assertEqual(row["compound_dose_mg"], 5000)

    def test_single_control_row_is_not_projected_as_target_dose(self):
        s7 = {"arms": [{"label": "Placebo", "compound_dose_mg": 5000}]}
        self.assertIsNone(_s7_for_claim(s7, {"ingredient_arm": "Creatine"}, self.s3))

    def test_arm_keyed_s7_requires_explicit_administered_role(self):
        s3 = {"arms": [
            {"label": "Creatine", "target_ingredient_presence": "yes", "role": None},
            {"label": "Placebo", "target_ingredient_presence": "no", "role": "administered"},
        ]}
        s7 = {"arms": [{"label": "Creatine", "compound_dose_mg": 5000}]}
        self.assertIsNone(_s7_for_claim(s7, {"ingredient_arm": "Creatine"}, s3))

    def test_top_level_s7_without_arms_gives_no_dose(self):
        old = {"extraction_version": "v1.24", "compound_dose_mg": 5000}     # pre-v1.37 shape
        self.assertIsNone(_s7_for_claim(old, {"ingredient_arm": "Creatine"}, self.s3))

    def test_matched_factorial_background_is_isolated(self):
        factorial = {"arms": [
            {"label": "A+B", "target_ingredient_presence": "yes", "role": "administered", "active_cointerventions": ["B"]},
            {"label": "B", "target_ingredient_presence": "no", "role": "administered", "active_cointerventions": ["B"]},
        ]}
        self.assertIsNone(_ineligible({"S3": {**factorial, "ingredient_isolated": "no"}, "record": {"ingredient": "A"}}))

    def test_claude_stream_transport_recovers_only_exact_max_turns_wrappers(self):
        from bsproof import claude_adapter
        schema = json.dumps({"type": "object", "required": ["x"],
                             "additionalProperties": False,
                             "properties": {"x": {"type": "integer"}}})

        def stream(tool_inputs, *, subtype="error_max_turns",
                   terminal="max_turns", errors=None, tool="StructuredOutput"):
            events = [{"type": "assistant", "message": {"content": [{
                "type": "tool_use", "name": tool, "input": value}]}}
                for value in tool_inputs]
            events.append({"type": "result", "subtype": subtype,
                           "terminal_reason": terminal, "errors": errors or [],
                           "total_cost_usd": 0.25,
                           "usage": {"input_tokens": 2, "output_tokens": 3}})
            return "\n".join(json.dumps(event) for event in events)

        for wrapped in ({"StructuredOutput": '{"x": 7}'},
                        {"$PARAMETER_NAME": '{"x": 7}'},
                        # v3 review readers, first full creatine run (2026-11-10)
                        {"dd": '{"x": 7}'},
                        {"$PARAMETER_VALUE": '{"x": 7}'},
                        {"$PARAMETER_NAME": "input", "$PARAMETER_NAME2": '{"x": 7}'}):
            payload, cost = claude_adapter._recover_max_turns_wrapper(
                stream([wrapped]), schema)
            self.assertEqual(payload, {"x": 7})
            self.assertEqual(cost, 0.25)
        arms_schema = json.dumps({
            "type": "object", "required": ["arms"],
            "additionalProperties": False,
            "properties": {"arms": {"type": "array",
                                      "items": {"type": "integer"}}}})
        nested_arms = stream([{"arms": {"arms": [1, 2]}}])
        self.assertEqual(
            claude_adapter._recover_max_turns_wrapper(nested_arms, arms_schema),
            ({"arms": [1, 2]}, 0.25))
        # Same redundant container on S5 `claims` / S5N `numbers` (v1.37 smoke
        # run, 2026-10-17); the schema still checks every item afterwards.
        claims_schema = json.dumps({
            "type": "object", "required": ["claims"], "additionalProperties": False,
            "properties": {"claims": {"type": "array", "items": {
                "type": "object", "required": ["a"], "additionalProperties": False,
                "properties": {"a": {"type": "integer"}}}}}})
        self.assertEqual(claude_adapter._recover_max_turns_wrapper(
            stream([{"claims": {"claims": [{"a": 1}]}}]), claims_schema), ({"claims": [{"a": 1}]}, 0.25))
        self.assertIsNone(claude_adapter._recover_max_turns_wrapper(
            stream([{"claims": {"claims": [{"a": 1, "a_note": "x"}]}}]), claims_schema)[0])
        # v3 review readers, vitamin D run (2026-11-13): the whole answer nested
        # under its array field, with or without identical top-level copies.
        facts_schema = json.dumps({
            "type": "object", "required": ["is_ma", "results"], "additionalProperties": False,
            "properties": {"is_ma": {"type": "boolean"},
                           "results": {"type": "array", "items": {"type": "integer"}}}})
        whole = {"is_ma": True, "results": [1, 2]}
        for shape in ({"results": whole}, {"results": whole, "is_ma": True},
                      {"results": {"is_ma": False, "results": []}}):
            self.assertEqual(claude_adapter._recover_max_turns_wrapper(stream([shape]), facts_schema)[0],
                             shape["results"])
        for bad in ({"results": whole, "is_ma": False},            # two different values: never choose
                    {"results": {"is_ma": True, "results": [1], "extra": 1}},  # the schema still decides
                    {"results": {"is_ma": True}}):                 # no inner array
            self.assertIsNone(claude_adapter._recover_max_turns_wrapper(stream([bad]), facts_schema)[0])
        refused_streams = (
            stream([{"x": 7}]),                         # direct is not recovery
            stream([{"arms": {"other": [1, 2]}}]),
            stream([{"StructuredOutput": {"x": 7}}]), # wrapper must be string
            stream([{"StructuredOutput": '{"x": "wrong"}'}]),
            stream([{"StructuredOutput": '{bad json'}]),
            stream([{"StructuredOutput": '{"x": 7}', "extra": 1}]),
            stream([{"dd": '{"x": 7}', "note": "input"}]),     # a non-placeholder extra key
            stream([{"$PARAMETER_NAME": "two words", "p2": '{"x": 7}'}]),
            stream([{"a": '{"x": 7}', "b": '{"x": 8}'}]),       # two candidate answers
            stream([{"dd": '{"x": 7'}]),
            stream([{"StructuredOutput": '{"x": 7}'}], tool="OtherTool"),
            stream([{"StructuredOutput": '{"x": 7}'}], subtype="cli_error",
                   terminal="execution_error"),
            stream([{"StructuredOutput": '{"x": 7}'}],
                   errors=["authentication_error: not logged in"]),
            stream([{"StructuredOutput": '{"x": 7}'}],
                   errors=["rate limit exceeded"]),
            stream([{"StructuredOutput": '{"x": 7}'},
                    {"StructuredOutput": '{"x": 8}'}]),
            stream([{"StructuredOutput": '{"x": 7}'},
                    {"StructuredOutput": '{bad json'}]),
        )
        for raw in refused_streams:
            self.assertIsNone(
                claude_adapter._recover_max_turns_wrapper(raw, schema)[0])
        self.assertEqual(claude_adapter._envelope_tokens(
            stream([{"StructuredOutput": '{"x": 7}'}]))["output"], 3)
        # Legacy/pilot single-envelope success remains ordinary parsing, never
        # the failed-turn recovery path.
        normal = json.dumps({"structured_output": {"x": 9},
                             "total_cost_usd": 0.1})
        self.assertEqual(claude_adapter._extract_payload(normal, schema),
                         ({"x": 9}, 0.1))
        wrapped_normal = json.dumps({
            "structured_output": {"StructuredOutput": '{"x": 9}'},
            "total_cost_usd": 0.1})
        self.assertEqual(claude_adapter._extract_payload(wrapped_normal),
                         ({"StructuredOutput": '{"x": 9}'}, 0.1))

    def test_claude_call_caches_recovered_output_but_never_fatal_output(self):
        import sqlite3
        from types import SimpleNamespace
        from unittest.mock import patch
        from bsproof import claude_adapter

        valid = {"funding_class": "undisclosed", "evidence_span": None}

        def stream(errors=None):
            return "\n".join(json.dumps(event) for event in (
                {"type": "assistant", "message": {"content": [{
                    "type": "tool_use", "name": "StructuredOutput",
                    "input": {"StructuredOutput": json.dumps(valid)}}]}},
                {"type": "result", "subtype": "error_max_turns",
                 "terminal_reason": "max_turns", "errors": errors or [],
                 "total_cost_usd": 0.2,
                 "usage": {"input_tokens": 2, "output_tokens": 3}},
            ))

        original_conn = claude_adapter._CONN
        conn = sqlite3.connect(":memory:", check_same_thread=False)
        conn.execute("CREATE TABLE c (k TEXT PRIMARY KEY, v TEXT, cost REAL)")
        claude_adapter._CONN = conn
        # The fatal calls dump their streams; keep them out of the real
        # out/claude_failures/, where they read as failures of a real run.
        no_dump = patch.object(claude_adapter, "_save_failure", return_value=None)
        no_dump.start()
        try:
            proc = SimpleNamespace(returncode=1, stdout=stream(), stderr="")
            with patch.object(claude_adapter.subprocess, "run", return_value=proc) as run:
                first, meta = claude_adapter.call("S8", {"case": "recover"}, retries=0)
                second, cached = claude_adapter.call("S8", {"case": "recover"}, retries=0)
            self.assertEqual(first, valid)
            self.assertTrue(meta["transport_recovered"])
            self.assertEqual(second, valid)
            self.assertTrue(cached["cached"])
            self.assertEqual(run.call_count, 1)

            fatal_proc = SimpleNamespace(
                returncode=1, stdout=stream(["rate limit exceeded"]), stderr="")
            with patch.object(claude_adapter.subprocess, "run", return_value=fatal_proc):
                refused, meta = claude_adapter.call(
                    "S8", {"case": "fatal"}, retries=0)
            self.assertIsNone(refused)
            self.assertTrue(meta["flagged"])

            fatal_stderr = SimpleNamespace(
                returncode=1, stdout=stream(),
                stderr="authentication_error: not logged in")
            with patch.object(claude_adapter.subprocess, "run", return_value=fatal_stderr):
                refused, meta = claude_adapter.call(
                    "S8", {"case": "fatal-stderr"}, retries=0)
            self.assertIsNone(refused)
            self.assertTrue(meta["flagged"])
            self.assertEqual(conn.execute("SELECT count(*) FROM c").fetchone()[0], 1)
        finally:
            no_dump.stop()
            claude_adapter._CONN = original_conn
            conn.close()

    def test_extraction_schemas_require_their_fields(self):
        try:
            from jsonschema import Draft7Validator
        except ImportError:
            self.skipTest("jsonschema unavailable")
        schemas = {name: json.loads((Path(__file__).parents[1] / "schemas" / name).read_text())
                   for name in ("s3_study.json", "s5_outcomes.json", "s7_form.json")}
        self.assertIn("n_analysed", schemas["s3_study.json"]["required"])
        self.assertTrue(Draft7Validator(schemas["s5_outcomes.json"]).is_valid({"claims": []}))
        self.assertFalse(Draft7Validator(schemas["s5_outcomes.json"]).is_valid({}))
        self.assertFalse(Draft7Validator(schemas["s3_study.json"]).is_valid({"arms": []}))
        self.assertTrue(Draft7Validator(schemas["s7_form.json"]).is_valid({"arms": []}))
        self.assertFalse(Draft7Validator(schemas["s7_form.json"]).is_valid(
            {"arms": [], "form_vocab_id": "x"}))                  # no top-level facts since v1.37
        from bsproof import claude_adapter
        self.assertEqual(claude_adapter.PROMPT_VERSION, "v1.39")
        shared = (Path(__file__).parents[1] / "prompts" / "_shared.md").read_text()
        self.assertIn("schema object directly", shared)
        self.assertIn("Never stringify", shared)
        self.assertNotIn("StructuredOutput", shared)
        for _agent, (_tier, _schema, prompt_f) in claude_adapter.AGENTS.items():
            neutral = claude_adapter._system_prompt(prompt_f)
            claude = claude_adapter._claude_system_prompt(prompt_f)
            self.assertNotIn("StructuredOutput", neutral)
            self.assertEqual(claude.count("CLAUDE SCHEMA RETURN CHANNEL"), 1)
            self.assertIn("DIRECT argument object", claude)
        root = Path(__file__).parents[1]
        production_source = (root / "bsproof" / "claude_adapter.py").read_text()
        self.assertIn("system = _claude_system_prompt(prompt_f)", production_source)


if __name__ == "__main__":
    unittest.main()
