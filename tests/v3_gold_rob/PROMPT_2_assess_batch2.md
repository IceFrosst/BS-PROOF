# Research task: a RoB 2 assessment of trial results, with quotes (batch 2 of 3)

Assess the risk of bias of each trial result listed at the end with the Cochrane **RoB 2** tool
(Sterne et al., BMJ 2019; the full guidance of 22 August 2019 at riskofbias.info), for
**individually randomised, parallel-group trials**, the **effect of assignment to
intervention** (intention to treat). The assessments will be used as a reference to test an
automated reader, so every answer must be checkable against the trial's own documents.

## Sources
- Read the trial's **full text** (the PMC link where given), its supplementary files, and its
  protocol and trial registration (ClinicalTrials.gov, ANZCTR, ISRCTN, ...) where they exist.
  The registration matters for domain 5.
- **Do not use any published risk-of-bias assessment** of these trials (from systematic
  reviews or elsewhere). This must be an independent assessment.
- If you cannot read a trial's full text, say so for that trial and do not assess it from the
  abstract.

## How to answer
1. Answer every signalling question below for each result: **Y, PY, PN, N or NI** (no
   information), or **NA** when the question is not asked because of an earlier answer (the
   "Asked when" column). 3.2 has no NI option.
2. **Every Y, PY, PN or N answer needs a verbatim quote** (at most 50 words), copied exactly
   from a named source: the paper (with its section), a supplement, the protocol or the
   registry entry (with its URL). A probably-yes or probably-no may rest on reasoning, but give
   the closest quote and one sentence of reasoning. For NI, say what you looked for and where.
3. Judge each domain with the RoB 2 **default decision algorithm** (low, some concerns, high),
   and the overall judgement: low if all domains are low; high if any domain is high (or
   several are some concerns in a way that substantially lowers confidence; say so if you use
   this); otherwise some concerns.
4. If you would **override** a default domain judgement as an expert assessor, keep the default
   in `domains` and explain the override in `override_note`.
5. Assess the specific result named (the measure and the end of the intervention). Domain 4
   and domain 5 can differ between outcomes of the same trial.

## The signalling questions

| id | Signalling question (RoB 2, effect of assignment to intervention) | Asked when |
|---|---|---|
| 1.1 | Was the allocation sequence random? | always |
| 1.2 | Was the allocation sequence concealed until participants were enrolled and assigned to interventions? | always |
| 1.3 | Did baseline differences between intervention groups suggest a problem with the randomization process? | always |
| 2.1 | Were participants aware of their assigned intervention during the trial? | always |
| 2.2 | Were carers and people delivering the interventions aware of participants' assigned intervention during the trial? | always |
| 2.3 | Were there deviations from the intended intervention that arose because of the trial context? | 2.1 or 2.2 is Y/PY/NI |
| 2.4 | Were these deviations likely to have affected the outcome? | 2.3 is Y/PY |
| 2.5 | Were these deviations from intended intervention balanced between groups? | 2.4 is Y/PY/NI |
| 2.6 | Was an appropriate analysis used to estimate the effect of assignment to intervention? | always |
| 2.7 | Was there potential for a substantial impact (on the result) of the failure to analyse participants in the group to which they were randomized? | 2.6 is N/PN/NI |
| 3.1 | Were data for this outcome available for all, or nearly all, participants randomized? | always |
| 3.2 | Is there evidence that the result was not biased by missing outcome data? (no NI option) | 3.1 is N/PN/NI |
| 3.3 | Could missingness in the outcome depend on its true value? | 3.2 is N/PN |
| 3.4 | Is it likely that missingness in the outcome depended on its true value? | 3.3 is Y/PY/NI |
| 4.1 | Was the method of measuring the outcome inappropriate? | always |
| 4.2 | Could measurement or ascertainment of the outcome have differed between intervention groups? | always |
| 4.3 | Were outcome assessors aware of the intervention received by study participants? | 4.1 and 4.2 are N/PN/NI |
| 4.4 | Could assessment of the outcome have been influenced by knowledge of intervention received? | 4.3 is Y/PY/NI |
| 4.5 | Is it likely that assessment of the outcome was influenced by knowledge of intervention received? | 4.4 is Y/PY/NI |
| 5.1 | Were the data that produced this result analysed in accordance with a pre-specified analysis plan that was finalized before unblinded outcome data were available for analysis? | always |
| 5.2 | Is the numerical result being assessed likely to have been selected, on the basis of the results, from multiple eligible outcome measurements (e.g. scales, definitions, time points) within the outcome domain? | always |
| 5.3 | Is the numerical result being assessed likely to have been selected, on the basis of the results, from multiple eligible analyses of the data? | always |

## Output
Write a short report, then end with **one JSON code block**, a list with one object per
numbered item below:

```json
[
  {
    "item": 1,
    "doi": "10.xxxx/...",
    "outcome": "muscle_strength",
    "result_assessed": "the measure and time point you assessed",
    "full_text_read": true,
    "sources": ["https://... (paper)", "https://... (registry)"],
    "answers": {
      "1.1": {"answer": "Y", "quote": "...", "source": "paper, Methods: Randomisation", "reasoning": null},
      "1.2": {"answer": "NI", "quote": null, "source": null, "reasoning": "no mention of concealment in the paper, protocol or registry"}
    },
    "domains": {"1": "some concerns", "2": "low", "3": "low", "4": "low", "5": "some concerns"},
    "overall": "some concerns",
    "override_note": null
  }
]
```

Include all 22 questions in `answers` for every item (NA where not asked).

## The trial results
1. DOI 10.1080/15502783.2026.2718846 (PMC: PMC13573523). Sánchez-Gómez Á 2026, "Could creatine supplementation combined with physical rehabilitation accelerate return to play in athletes with patellar tendinopathy?", Journal of the International Society of Sports Nutrition.
   Outcome: lean body mass (`lean_body_mass`). Result to assess: Muscle mass (BIA), supplement vs control at the end of the intervention.
2. DOI 10.1080/15502783.2026.2718846 (PMC: PMC13573523). Sánchez-Gómez Á 2026, "Could creatine supplementation combined with physical rehabilitation accelerate return to play in athletes with patellar tendinopathy?", Journal of the International Society of Sports Nutrition.
   Outcome: muscle strength (`muscle_strength`). Result to assess: 5-RM knee extension, injured leg, supplement vs control at the end of the intervention.
3. DOI 10.1111/irv.12615 (PMC: PMC6379634). Loeb M 2019, "Effect of Vitamin D supplementation to reduce respiratory infections in children and adolescents in Vietnam: A randomized controlled trial", Influenza and other respiratory viruses.
   Outcome: acute respiratory infection (`respiratory_infection`). Result to assess: ≥1 RT-PCR confirmed viral infection; RT-PCR confirmed influenza A or B; RT-PCR confirmed non-influenza virus, supplement vs control at the end of the intervention.
4. DOI 10.1123/ijspp.2018-0084. Wyon MA 2019, "Effect of Vitamin D on Muscle Function and Injury in Elite Adolescent Dancers: A Randomized Double-Blind Study", International journal of sports physiology and performance.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Mid-thigh pull (male); Mid-thigh pull (female), supplement vs control at the end of the intervention.
5. DOI 10.1123/ijspp.2018-0084. Wyon MA 2019, "Effect of Vitamin D on Muscle Function and Injury in Elite Adolescent Dancers: A Randomized Double-Blind Study", International journal of sports physiology and performance.
   Outcome: muscle power (`muscle_power`). Result to assess: Countermovement jump (male); Countermovement jump (female); Hop height left (male); Hop height left (female); Hop height right (male); Hop height right (female); Depth jump (male); Depth jump (female); RSI (male); RSI (female), supplement vs control at the end of the intervention.
6. DOI 10.1136/bmj-2022-071230 (PMC: PMC9449358). Jolliffe DA 2022, "Effect of a test-and-treat approach to vitamin D supplementation on risk of all cause acute respiratory tract infection and covid-19: phase 3 randomised controlled trial (CORONAVIT)", BMJ (Clinical research ed.).
   Outcome: acute respiratory infection (`respiratory_infection`). Result to assess: ≥1 swab or doctor confirmed ARI (800 IU/day offer); ≥1 swab or doctor confirmed ARI (3200 IU/day offer), supplement vs control at the end of the intervention.
7. DOI 10.1136/bmjsem-2024-002019 (PMC: PMC11429360). Middelkoop K 2024, "Influence of vitamin D supplementation on muscle strength and exercise capacity in South African schoolchildren: secondary outcomes from a randomised controlled trial (ViDiKids)", BMJ open sport & exercise medicine.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Grip strength, supplement vs control at the end of the intervention.
8. DOI 10.1136/bmjsem-2024-002019 (PMC: PMC11429360). Middelkoop K 2024, "Influence of vitamin D supplementation on muscle strength and exercise capacity in South African schoolchildren: secondary outcomes from a randomised controlled trial (ViDiKids)", BMJ open sport & exercise medicine.
   Outcome: muscle power (`muscle_power`). Result to assess: Standing long jump, supplement vs control at the end of the intervention.
9. DOI 10.1186/s12986-015-0029-y (PMC: PMC4589960). Agergaard J 2015, "Does vitamin-D intake during resistance training improve the skeletal muscle hypertrophic and strength response in young and elderly men? - a randomized controlled trial", Nutrition & metabolism.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Isometric knee extension strength, % change (young); Isometric knee extension strength, % change (elderly), supplement vs control at the end of the intervention.
