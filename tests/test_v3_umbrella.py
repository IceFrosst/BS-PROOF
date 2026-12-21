"""An umbrella review (a review of reviews) is never graded (CLAUDE.md invariant 6)."""
import unittest

from v3 import reviews as RV


class Umbrella(unittest.TestCase):
    def test_titles(self):
        for t in ("The beneficial effects of omega-3 polyunsaturated fatty acids on controlling blood pressure: "
                  "An umbrella meta-analysis.",
                  "Effect of vitamin D supplementation on non-skeletal disorders: a systematic review of "
                  "meta-analyses and randomised trials.",
                  "An overview of systematic reviews of creatine"):
            self.assertTrue(RV.is_umbrella(t), t)
        for t in ("Creatine Supplementation and Lower Limb Strength Performance: A Systematic Review and Meta-Analyses.",
                  "Omega-3 for bipolar disorder: meta-analyses of use in mania and bipolar depression.",
                  "Meta-analyses of therapies for postmenopausal osteoporosis. VIII: Meta-analysis of the efficacy "
                  "of vitamin D treatment", None, ""):
            self.assertFalse(RV.is_umbrella(t), t)

    def test_offer_refuses_with_its_reason(self):
        rv = RV.ReviewFacts(id="doi:x", title="Omega-3 and blood pressure: an umbrella review", text_tier="full_text",
                            search_date=None, critical_flaws=0,
                            results=[{"outcome_id": "blood_pressure_systolic", "estimate": -2.7}])
        r, m, why = RV._offer(rv, "blood_pressure_systolic", {"id": "adult"})
        self.assertIsNone(r)
        self.assertIn("umbrella", why)
        self.assertEqual(RV._offer(rv, "triglycerides", {"id": "adult"})[2], "no result for this outcome")
