"""The dose gold set (tests/v3_gold_dose/, docs/DECISIONS.md 2026-12-21 dose rules) stays well formed."""
import glob
import json
import unittest
from pathlib import Path

GOLD = sorted(glob.glob(str(Path(__file__).resolve().parent / "v3_gold_dose" / "*.json")))
UNIT = {"creatine": "dose_g_day", "vitamin_d": "dose_ug_day", "omega_3": "dose_mg_day"}


class DoseGold(unittest.TestCase):
    def test_files(self):
        self.assertGreaterEqual(len(GOLD), 9)
        for f in GOLD:
            g = json.loads(Path(f).read_text())
            with self.subTest(f=Path(f).name):
                self.assertTrue(g["review"].startswith("doi:"))
                self.assertIn("by eye", g["checked"])
                key = UNIT[g["ingredient"]]
                for e in g["trials"]:
                    self.assertTrue(e["printed"])
                    self.assertIn(key, e)
                    v = e[key]
                    # a dose is a positive number, or null with its reason (invariant 5)
                    if v is None:
                        self.assertTrue(e.get("unknown") or any(k.startswith("arms_") for k in e))
                    else:
                        self.assertGreater(v, 0)
