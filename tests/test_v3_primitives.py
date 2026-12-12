"""The v2 primitives v3 inherits (v3/primitives.py), re-verified WITHOUT v2's own tests.

Three kinds of reference, none of them v2 code:

1. Published output. metafor's REML random-effects model on its BCG vaccine
   example (dat.bcg, Colditz et al. 1994; log risk ratios), printed on the
   metafor reference page for rma.uni
   (https://wviechtb.github.io/metafor/reference/rma.uni.html, read 2026-11-09):
   tau^2 = 0.3132, I^2 = 92.22 %, Q(df = 12) = 152.2330, estimate -0.7145,
   se 0.1798, CI -1.0669 to -0.3622. The 13 trials' counts below are the
   dat.bcg table; that seven statistics match to 4 decimals checks the data
   and the code together.
2. An independent re-implementation in this file: REML by direct numerical
   maximisation of the restricted log-likelihood (golden section, no score
   equation), Hartung-Knapp and Hedges' g from their textbook formulas.
3. Chemistry: molar masses in vocab/v3/forms.json re-computed from the formula
   with IUPAC standard atomic weights (abridged).
"""
import math
import re
import unittest

from v3 import primitives as P
from v3 import vocab

# dat.bcg: (tpos, tneg, cpos, cneg) per trial.
BCG = [(4, 119, 11, 128), (6, 300, 29, 274), (3, 228, 11, 209), (62, 13536, 248, 12619),
       (33, 5036, 47, 5761), (180, 1361, 372, 1079), (8, 2537, 10, 619),
       (505, 87886, 499, 87892), (29, 7470, 45, 7232), (17, 1699, 65, 1600),
       (186, 50448, 141, 27197), (5, 2493, 3, 2338), (27, 16886, 29, 17825)]


def bcg_log_rr():
    ys, vs = [], []
    for a, b, c, d in BCG:
        ys.append(math.log((a / (a + b)) / (c / (c + d))))
        vs.append(1 / a - 1 / (a + b) + 1 / c - 1 / (c + d))
    return ys, vs


def reml_loglik(tau2, ys, vs):
    w = [1 / (v + tau2) for v in vs]
    sw = sum(w)
    mu = sum(wi * y for wi, y in zip(w, ys)) / sw
    return -0.5 * (sum(math.log(v + tau2) for v in vs) + math.log(sw)
                   + sum(wi * (y - mu) ** 2 for wi, y in zip(w, ys)))


def independent_reml_tau2(ys, vs, hi=10.0):
    a, b = 0.0, hi
    g = (math.sqrt(5) - 1) / 2
    for _ in range(200):
        c, d = b - g * (b - a), a + g * (b - a)
        if reml_loglik(c, ys, vs) > reml_loglik(d, ys, vs):
            b = d
        else:
            a = c
    t = (a + b) / 2
    return t if reml_loglik(t, ys, vs) >= reml_loglik(0.0, ys, vs) else 0.0


class MetaforBCG(unittest.TestCase):
    def setUp(self):
        self.ys, self.vs = bcg_log_rr()
        self.r = P.random_effects_meta_analysis(self.ys, self.vs, confidence_level=0.95)

    def test_matches_published_metafor_output(self):
        r = self.r
        self.assertAlmostEqual(r.tau2, 0.3132, places=4)
        self.assertAlmostEqual(r.q, 152.2330, places=4)
        self.assertEqual(r.df, 12)
        self.assertAlmostEqual(r.estimate, -0.7145, places=4)
        self.assertAlmostEqual(r.standard_error, 0.1798, places=4)
        self.assertAlmostEqual(r.ci_lower, -1.0669, places=4)
        self.assertAlmostEqual(r.ci_upper, -0.3622, places=4)

    def test_i2_definitions_differ_and_both_are_known(self):
        # v2's i_squared is the Q-based (Q-df)/Q; metafor prints the tau^2-based one.
        q, k = self.r.q, len(self.ys)
        self.assertAlmostEqual(self.r.i2, (q - (k - 1)) / q, places=12)
        self.assertAlmostEqual(self.r.i2, 0.9212, places=4)
        w = [1 / v for v in self.vs]
        s2 = (k - 1) * sum(w) / (sum(w) ** 2 - sum(x * x for x in w))
        self.assertAlmostEqual(self.r.tau2 / (self.r.tau2 + s2), 0.9222, places=4)

    def test_reml_matches_independent_maximisation(self):
        self.assertAlmostEqual(P.reml_tau2(self.ys, self.vs),
                               independent_reml_tau2(self.ys, self.vs), places=6)

    def test_hartung_knapp_matches_textbook_formula(self):
        tau2 = self.r.tau2
        w = [1 / (v + tau2) for v in self.vs]
        mu = sum(wi * y for wi, y in zip(w, self.ys)) / sum(w)
        k = len(self.ys)
        expected = sum(wi * (y - mu) ** 2 for wi, y in zip(w, self.ys)) / ((k - 1) * sum(w))
        self.assertAlmostEqual(P.hartung_knapp_variance(self.ys, self.vs, tau2), expected, places=12)


    def test_hartung_knapp_ad_hoc_floor_binds_when_trials_agree_too_well(self):
        # Near-identical effects: the HK scale q < 1, so the floor (never below the
        # random-effects Wald variance) must apply -- vocab/v3/rules.json pooling.ci_method.
        ys, vs = [0.30, 0.31, 0.29, 0.30], [0.04, 0.05, 0.03, 0.06]
        tau2 = P.reml_tau2(ys, vs)
        w = [1 / (v + tau2) for v in vs]
        mu = sum(wi * y for wi, y in zip(w, ys)) / sum(w)
        q = sum(wi * (y - mu) ** 2 for wi, y in zip(w, ys)) / (len(ys) - 1)
        self.assertLess(q, 1.0)
        self.assertAlmostEqual(P.hartung_knapp_variance(ys, vs, tau2), 1 / sum(w), places=12)


class IndependentSmallCases(unittest.TestCase):
    def test_reml_on_homogeneous_and_heterogeneous_sets(self):
        cases = [([0.1, 0.12, 0.09, 0.11], [0.04, 0.05, 0.03, 0.06]),     # tau^2 should be 0
                 ([0.8, -0.2, 0.5, 0.1, 1.2], [0.02, 0.03, 0.05, 0.02, 0.04]),
                 ([0.3, 0.6, 0.9], [0.1, 0.1, 0.1])]
        for ys, vs in cases:
            with self.subTest(ys=ys):
                self.assertAlmostEqual(P.reml_tau2(ys, vs), independent_reml_tau2(ys, vs), places=6)

    def test_hedges_g_textbook_formula(self):
        m1, s1, n1, m2, s2, n2 = 103.0, 5.5, 50, 100.0, 4.5, 50
        sp = math.sqrt(((n1 - 1) * s1 ** 2 + (n2 - 1) * s2 ** 2) / (n1 + n2 - 2))
        d = (m1 - m2) / sp
        j = 1 - 3 / (4 * (n1 + n2 - 2) - 1)
        g = j * d
        r = P.hedges_g(m1, s1, n1, m2, s2, n2)
        self.assertAlmostEqual(r.cohens_d, d, places=10)
        self.assertAlmostEqual(r.g, g, places=10)
        # variance with g in the second term (metafor escalc "SMD"), not J^2 * var(d)
        self.assertAlmostEqual(r.variance, 1 / n1 + 1 / n2 + g ** 2 / (2 * (n1 + n2)), places=12)


class DedupIdentity(unittest.TestCase):
    def test_registry_id_found_inside_free_text(self):
        self.assertEqual(P.registry_id("NCT01234567 (primary outcome paper)"), "nct01234567")
        self.assertIsNone(P.registry_id("ChiCTR"))  # a bare prefix is not an id

    def test_two_papers_of_one_trial_collapse_and_different_trials_do_not(self):
        recs = [{"id": "a", "nct": "NCT01234567", "doi": "10.1/x"},
                {"id": "b", "registration_id": "nct01234567 secondary analysis", "doi": "10.1/y"},
                {"id": "c", "doi": "10.1/z"}]
        self.assertEqual(len({P.canonical_id(r) for r in recs}), 2)
        unique, _, _ = P.dedup(recs)
        self.assertEqual(len(unique), 2)


# IUPAC standard atomic weights, abridged (4-5 significant figures).
ATOMIC = {"H": 1.008, "C": 12.011, "N": 14.007, "O": 15.999, "Na": 22.990, "Mg": 24.305, "Cl": 35.45}


def formula_mass(formula: str) -> float:
    def group(s: str) -> float:
        total, i = 0.0, 0
        while i < len(s):
            if s[i] == "(":
                depth, j = 1, i + 1
                while depth:
                    depth += {"(": 1, ")": -1}.get(s[j], 0)
                    j += 1
                n = re.match(r"\d*", s[j:]).group(0)
                total += group(s[i + 1:j - 1]) * int(n or 1)
                i = j + len(n)
            else:
                m = re.match(r"([A-Z][a-z]?)(\d*)", s[i:])
                total += ATOMIC[m.group(1)] * int(m.group(2) or 1)
                i += len(m.group(0))
        return total
    total = 0.0
    for part in formula.split("."):
        m = re.match(r"^(\d*)(.*)$", part)
        total += int(m.group(1) or 1) * group(m.group(2))
    return total


class FormMolarMasses(unittest.TestCase):
    def test_every_stated_molar_mass_matches_its_formula(self):
        forms = vocab.load("forms")["items"]
        checked = 0
        for ing, item in forms.items():
            for fid, f in item["value"]["forms"].items():
                if not f.get("formula"):
                    self.assertNotIn("molar_mass_g_mol", f, f"{fid}: a mass without a formula")
                    continue
                with self.subTest(form=fid):
                    self.assertAlmostEqual(f["molar_mass_g_mol"], formula_mass(f["formula"]), places=2)
                    checked += 1
        self.assertGreaterEqual(checked, 10)

    def test_active_mass_is_the_active_part(self):
        forms = vocab.load("forms")["items"]
        self.assertAlmostEqual(forms["creatine"]["value"]["forms"]["creatine_monohydrate"]["active_mass_g_mol"],
                               formula_mass("C4H9N3O2"), places=2)
        for fid, f in forms["magnesium"]["value"]["forms"].items():
            if f.get("formula"):
                self.assertAlmostEqual(f["active_mass_g_mol"], ATOMIC["Mg"], places=3)


if __name__ == "__main__":
    unittest.main()
