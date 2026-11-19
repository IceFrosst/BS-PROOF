"""RoB 2 default decision trees (v3/rob2.py) against the guidance tables, typed in
row by row from the RoB 2 guidance for parallel-group trials (22 August 2019):
Tables 4, 6, 10, 12 and 14. Each table row is a pattern; every combination of
answers is checked against the rows independently of the code's branching."""
import itertools

import pytest

from v3 import rob2

YP, NP, NI = {"Y", "PY"}, {"N", "PN"}, {"NI"}
ANY = YP | NP | NI
NA = {None}            # 'Not applicable': the question is not asked on this path
L, S, H = rob2.LOW, rob2.SOME, rob2.HIGH

# (pattern per question, judgement). Table 4 (domain 1): 1.1, 1.2, 1.3.
T4 = [((YP | NI, YP, NI | NP), L),
      ((YP, YP, YP), S),
      ((NP | NI, YP, YP), S),
      ((ANY, NI, NP | NI), S),
      ((ANY, NI, YP), H),
      ((ANY, NP, ANY), H)]
# Gap in Table 4, from Table 3 'Some concerns' (i.1) concealed AND (i.2.1) not random.
T4_GAP = [((NP, YP, NP | NI), S)]

# Table 6 part 1: 2.1, 2.2 ('both' / 'either'), 2.3, 2.4, 2.5.
def t6_part1(a21, a22, a23, a24, a25):
    if a21 in NP and a22 in NP:
        return L if (a23, a24, a25) == (None, None, None) else "invalid"
    if a23 is None:                       # asked whenever 2.1 or 2.2 is Y/PY/NI
        return "invalid"
    if a23 in NP:
        return L if (a24, a25) == (None, None) else "invalid"
    if a23 in NI:
        return S if (a24, a25) == (None, None) else "invalid"
    if a24 in NP:
        return S if a25 is None else "invalid"
    if a24 in YP | NI:
        if a25 in YP:
            return S
        if a25 in NP | NI:
            return H
    return "invalid"

# Table 6 part 2: 2.6, 2.7.
T6B = [((YP, NA), L), ((NP | NI, NP), S), ((NP | NI, YP | NI), H)]
# Table 10: 3.1, 3.2 (no NI), 3.3, 3.4.
T10 = [((YP, NA, NA, NA), L),
       ((NP | NI, YP, NA, NA), L),
       ((NP | NI, NP, NP, NA), L),
       ((NP | NI, NP, YP | NI, NP), S),
       ((NP | NI, NP, YP | NI, YP | NI), H)]
# Table 12: 4.1-4.5.
T12 = [((NP | NI, NP, NP, NA, NA), L),
       ((NP | NI, NP, YP | NI, NP, NA), L),
       ((NP | NI, NP, YP | NI, YP | NI, NP), S),
       ((NP | NI, NP, YP | NI, YP | NI, YP | NI), H),
       ((NP | NI, NI, NP, NA, NA), S),
       ((NP | NI, NI, YP | NI, NP, NA), S),
       ((NP | NI, NI, YP | NI, YP | NI, NP), S),
       ((NP | NI, NI, YP | NI, YP | NI, YP | NI), H),
       ((YP, ANY | NA, ANY | NA, ANY | NA, ANY | NA), H),
       ((ANY, YP, ANY | NA, ANY | NA, ANY | NA), H)]
# Table 14: 5.1, 5.2, 5.3.
T14 = [((YP, NP, NP), L),
       ((NP | NI, NP, NP), S),
       ((ANY, NP, NI), S),
       ((ANY, NI, NP), S),
       ((ANY, NI, NI), S),
       ((ANY, YP, ANY), H),
       ((ANY, ANY, YP), H)]


def _rows(table, combo):
    return {j for pat, j in table if all(c in p for c, p in zip(combo, pat))}


def _answers(qs, combo):
    return {q: v for q, v in zip(qs, combo) if v is not None}


def _combos(n, with_na=True):
    vals = list(rob2.ANSWERS) + ([None] if with_na else [])
    return itertools.product(vals, repeat=n)


def test_domain_1_matches_table_4_for_every_answer():
    for combo in _combos(3, with_na=False):
        hits = _rows(T4, combo) | _rows(T4_GAP, combo)
        assert len(hits) == 1, combo
        assert rob2.domain(1, _answers(rob2.QUESTIONS[1], combo)) == hits.pop(), combo


def test_domain_2_matches_table_6_for_every_path():
    checked = 0
    for c in _combos(5):
        p1 = t6_part1(*c)
        if p1 == "invalid" or None in c[:2]:
            continue
        for c2 in _combos(2):
            hits = _rows(T6B, c2)
            if len(hits) != 1:
                continue
            p2 = hits.pop()
            want = H if H in (p1, p2) else S if S in (p1, p2) else L
            got = rob2.domain(2, _answers(rob2.QUESTIONS[2], c + c2))
            assert got == want, (c, c2)
            checked += 1
    assert checked > 100


def test_domain_3_matches_table_10():
    checked = 0
    for c in _combos(4):
        if c[1] == "NI":
            continue
        hits = _rows(T10, c)
        if len(hits) == 1:
            assert rob2.domain(3, _answers(rob2.QUESTIONS[3], c)) == hits.pop(), c
            checked += 1
    assert checked >= 40


def test_domain_4_matches_table_12():
    checked = 0
    for c in _combos(5):
        if None in c[:2] and not (c[0] in YP or c[1] in YP):
            continue
        hits = _rows(T12, c)
        if len(hits) == 1:
            assert rob2.domain(4, _answers(rob2.QUESTIONS[4], c)) == hits.pop(), c
            checked += 1
    assert checked > 100


def test_domain_5_matches_table_14_for_every_answer():
    for combo in _combos(3, with_na=False):
        hits = _rows(T14, combo)
        assert len(hits) == 1, combo
        assert rob2.domain(5, _answers(rob2.QUESTIONS[5], combo)) == hits.pop(), combo


@pytest.mark.parametrize("n,answers", [
    (1, {"1.1": "Y", "1.2": "Y"}),                    # 1.3 needed
    (1, {"1.2": "Y", "1.3": "N"}),                    # 1.1 needed
    (2, {"2.1": "N", "2.6": "Y"}),                    # 2.2 needed for 'both N/PN'
    (2, {"2.1": "Y", "2.2": "N", "2.6": "Y"}),        # 2.3 needed
    (3, {"3.1": "N"}),
    (4, {"4.1": "N", "4.2": "N"}),                    # 4.3 needed
    (5, {"5.2": "N", "5.3": "N"}),                    # 5.1 needed
])
def test_a_needed_answer_missing_leaves_the_domain_unknown(n, answers):
    assert rob2.domain(n, answers) is None


@pytest.mark.parametrize("n,answers,want", [
    (1, {"1.2": "N"}, H),                             # decided before 1.1 / 1.3
    (2, {"2.6": "N", "2.7": "Y"}, H),                 # part 2 High, part 1 unknown
    (4, {"4.2": "Y"}, H),
    (5, {"5.3": "PY"}, H),
])
def test_a_judgement_reached_before_the_missing_answer_stands(n, answers, want):
    assert rob2.domain(n, answers) == want


def test_invalid_answers_raise():
    with pytest.raises(ValueError):
        rob2.domain(1, {"1.1": "Y", "1.2": "maybe", "1.3": "N"})
    with pytest.raises(ValueError):
        rob2.domain(3, {"3.1": "N", "3.2": "NI"})     # 3.2 has no 'No information'


def test_overall_is_the_worst_domain_and_unknown_never_reads_low():
    assert rob2.overall({1: L, 2: L, 3: L, 4: L, 5: L}) == L
    assert rob2.overall({1: L, 2: S, 3: S, 4: S, 5: S}) == S     # many Some concerns stay Some concerns
    assert rob2.overall({1: H, 2: None, 3: L, 4: L, 5: L}) == H
    assert rob2.overall({1: L, 2: None, 3: L, 4: L, 5: L}) is None
    assert rob2.overall({1: S, 2: None, 3: L, 4: L, 5: L}) is None


def test_assess_counts_some_concerns():
    low = {"1.1": "Y", "1.2": "Y", "1.3": "N", "2.1": "N", "2.2": "N", "2.6": "Y",
           "3.1": "Y", "4.1": "N", "4.2": "N", "4.3": "N", "5.1": "Y", "5.2": "N", "5.3": "N"}
    r = rob2.assess(low)
    assert r["overall"] == L and r["some_concerns_domains"] == 0
    r = rob2.assess({**low, "1.2": "NI", "5.1": "NI"})
    assert r["overall"] == S and r["some_concerns_domains"] == 2
