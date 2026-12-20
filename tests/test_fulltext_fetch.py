"""fetch_xml retries a transient error and then fails loudly, never with None (kept from
the v2 table-fetch tests, 2026-12-20: v3 reads every full text through sources.fulltext)."""
import unittest
from unittest.mock import patch

from sources import fulltext
from sources.http import SourceError


class FetchXml(unittest.TestCase):
    def test_fetch_xml_retries_transient_errors(self):
        calls = []

        class R:
            def __init__(self, code, text=""):
                self.status_code, self.text = code, text

        def fake_get(*_a, **_k):
            calls.append(1)
            return R(503) if len(calls) < 3 else R(200, "<article/>")
        import httpx
        with patch.object(httpx, "get", fake_get), patch("time.sleep", lambda *_: None):
            self.assertEqual(fulltext.fetch_xml("PMC999999001", use_cache=False), "<article/>")
        self.assertEqual(len(calls), 3)

    def test_fetch_xml_gives_up_with_an_error_not_none(self):
        import httpx
        with patch.object(httpx, "get", lambda *_a, **_k: type("R", (), {"status_code": 502, "text": ""})()), \
                patch("time.sleep", lambda *_: None):
            with self.assertRaises(SourceError):
                fulltext.fetch_xml("PMC999999002", use_cache=False)


if __name__ == "__main__":
    unittest.main()
