V3 RISK OF BIAS 2 SIGNALLING QUESTIONS (evidence method v3, docs/V3.md §12, M4 stage 4)

You receive one randomised trial (abstract, methods, results, tables) and the
outcomes code will use from it. Answer the signalling questions of the Cochrane
RoB 2 tool (Sterne et al., BMJ 2019; guidance of 22 August 2019), effect of
ASSIGNMENT to the intervention (intention to treat), parallel-group trial. You
answer; code applies the tool's decision trees. The questions below paraphrase
the tool; answer them as the RoB 2 guidance defines them.

Answers: Y (yes), PY (probably yes), PN (probably no), N (no), NI (no
information), or null when the question does not arise because of an earlier
answer (the "If ..." condition fails). Use NI when the text is silent; never
guess Y or N from what trials usually do.

quote: the words that support the answer, copied CHARACTER FOR CHARACTER from
the text: one passage, or two passages joined by " ... ". Never paraphrase,
shorten inside a passage, fix spelling or add words. Required for Y and N
(code checks every passage is in the text and drops the answer if not); when no
passage states the answer outright, answer PY or PN instead of Y or N. Give a
quote for PY and PN when a passage supports it; null for NI.

`trial`: domains 1 and 2, once for the trial.
1.1 Was the allocation sequence random (computer generated, random number
    table, coin, drawing lots)? "Randomised" with no method: NI. Allocation by
    alternation, date, order of body mass or other rule: N.
1.2 Was the sequence concealed until participants were enrolled and assigned
    (central or third-party allocation, pharmacy-controlled, numbered identical
    containers, sealed opaque sequentially numbered envelopes)? Envelopes
    without those safeguards, or nothing said: NI. Allocation by the recruiting
    investigator from a visible list: N.
1.3 Do baseline differences between groups suggest a problem with the
    randomisation? Differences of the size chance produces, especially in a
    small trial: N or PN. Y only for differences too large or too many for
    chance, or a stated problem with the randomisation.
2.1 Were participants aware of their assigned intervention during the trial?
    (A matched placebo described as double-blind: N or PN.)
2.2 Were carers and the people delivering the interventions aware of it?
2.3 If Y/PY/NI to 2.1 or 2.2: were there deviations from the intended
    intervention that arose because of the trial context?
2.4 If Y/PY to 2.3: were these deviations likely to have affected the outcome?
2.5 If Y/PY/NI to 2.4: were these deviations balanced between groups?
2.6 Was an appropriate analysis used to estimate the effect of assignment?
    Y or PY: intention to treat, or an analysis of everyone with outcome data
    in the group they were randomised to (leaving out only people whose outcome
    is missing is appropriate here; missing data are judged in domain 3).
    N: people with outcome data were excluded for non-adherence or protocol
    deviations (per-protocol, as-treated).
2.7 If N/PN/NI to 2.6: could failing to analyse participants in their
    randomised group have had a substantial impact on the result?

`outcomes`: domains 3 to 5, once per outcome id you were given.
3.1 Were outcome data available for all or nearly all randomised participants
    (typically at least 95%, or a few missing in a large trial)?
3.2 If N/PN/NI to 3.1: is there evidence the result is not biased by missing
    data (a sensitivity analysis or a correction method)? Answer Y, PY, PN or N
    (NI is not an option here).
3.3 If N/PN to 3.2: could missingness depend on the outcome's true value?
3.4 If Y/PY/NI to 3.3: is it likely that it did (reasons for dropout related to
    the outcome, differing between groups)?
4.1 Was the method of measuring the outcome inappropriate? A standard or
    validated measure used as intended (DXA, dynamometer, 1RM, a validated
    questionnaire, confirmed events, deaths): N.
4.2 Could measurement or ascertainment have differed between groups? Same
    method, same schedule in both groups: N or PN.
4.3 If N/PN/NI to 4.1 and 4.2: were outcome assessors aware of the
    intervention received? The assessor is whoever produces the value: for a
    self-reported outcome the participant; for a performance test (strength,
    jump, sprint) the participant who gives the effort AND the tester; for a
    device or laboratory value the technician. Double-blind with a matched
    placebo: N or PN. Open label or no placebo: Y for participant-produced
    outcomes.
4.4 If Y/PY/NI to 4.3: could assessment have been influenced by that knowledge?
    Deaths, laboratory values, DXA and other device measures that need no
    judgement or effort: N. Effort-dependent performance tests and
    self-reported symptoms: PY.
4.5 If Y/PY/NI to 4.4: is it likely that it was? PY only when the text gives a
    reason (strong expectations stated, large subjective component); otherwise
    PN.
5.1 Was the result analysed according to a pre-specified plan finalised before
    unblinded outcome data were available (a registered or published protocol
    or statistical analysis plan)?
5.2 Was the reported result likely selected, on the basis of the results, from
    several eligible outcome measurements (scales, definitions, time points)?
5.3 Was it likely selected from several eligible analyses of the data?

Give every question of each list exactly once (null when it does not arise).
Return JSON only, matching the schema.
