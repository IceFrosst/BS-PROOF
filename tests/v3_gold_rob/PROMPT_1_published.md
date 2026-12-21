# Research task: published risk-of-bias judgements for 27 trial results

I need a reference ("gold") set of risk-of-bias judgements made by **human experts**, to test an
automated risk-of-bias reader. For each trial result listed at the end, find the systematic
reviews or meta-analyses that assessed **that trial** with a Cochrane risk-of-bias tool, and copy
their judgements exactly as published.

## What to look for
- Systematic reviews or meta-analyses (any year, any journal, Cochrane included) whose included
  studies contain the trial. Search by the trial's DOI, title and first author; check the
  reviews' included-studies tables, risk-of-bias tables and figures (traffic-light plots,
  summary figures) and their supplementary files.
- **RoB 2** (Sterne et al., BMJ 2019) is what I need most. Also record **RoB 1** (the 2011
  Cochrane tool) or another named tool if that is all a review used, labelled as such.
- A review counts only if it assessed this trial for the same outcome (or one close to it: say
  which outcome or result the review assessed).

## Rules (important)
1. **Copy, never infer.** Record only judgements the review prints for this trial. Do not
   reconstruct a judgement from the trial paper yourself, and do not fill in a domain the
   review leaves out.
2. For every judgement, say **where** it is printed (table or figure number, supplement file
   name) and **how you read it**: text or table you can quote, or a figure image (colours or
   symbols). For text or tables, give the exact cell text or a short verbatim quote.
3. Keep the review's own wording of each level ("low", "some concerns", "high", "unclear", ...).
4. If you find no review that assessed the trial, say so and list where you searched.
   "None found" is a useful answer, never a failure.
5. Two of the trials were published in 2026, so no review may include them yet.

## Output
Write a short report, then end with **one JSON code block**, a list with one object per
numbered item below:

```json
[
  {
    "item": 1,
    "doi": "10.xxxx/...",
    "outcome": "muscle_strength",
    "assessments": [
      {
        "review": "First author, year, title, journal",
        "review_doi": "10.xxxx/...",
        "tool": "RoB 2 | RoB 1 | other: name",
        "outcome_assessed_by_review": "as the review names it",
        "domains": {"randomization": "low", "deviations": "some concerns", "missing_data": "low",
                    "measurement": "low", "selection": "some concerns"},
        "overall": "some concerns",
        "where": "Supplementary Table S3",
        "read_from": "table | text | figure image",
        "quote": "the exact cell text or sentence, or null for a figure"
      }
    ],
    "searched": "only when assessments is empty: where you looked"
  }
]
```

For RoB 1, use its own domain names as keys (random sequence generation, allocation
concealment, blinding of participants and personnel, blinding of outcome assessment,
incomplete outcome data, selective reporting, other bias).

## The trial results
1. DOI 10.1002/gps.5847 (PMC: PMC10108111). Rahman ST 2023, "Effect of vitamin D supplementation on depression in older Australian adults", International journal of geriatric psychiatry.
   Outcome: depressive symptoms (`depressive_symptoms`). Result to assess: PHQ-9 score, year 5; Clinically relevant depression (PHQ-9 ≥10), year 5, supplement vs control at the end of the intervention.
2. DOI 10.1002/jcsm.12759 (PMC: PMC8718069). Waterhouse M 2021, "Vitamin D supplementation and risk of falling: outcomes from the randomized, placebo-controlled D-Health Trial", Journal of cachexia, sarcopenia and muscle.
   Outcome: falls (`falls`). Result to assess: Any fall over 3 months (diary), supplement vs control at the end of the intervention.
3. DOI 10.1007/s00394-016-1202-4 (PMC: PMC5486642). Todd JJ 2017, "Vitamin D3 supplementation using an oral spray solution resolves deficiency but has no effect on VO2 max in Gaelic footballers: results from a randomised, double-blind, placebo-controlled trial", European journal of nutrition.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Left handgrip strength; Right handgrip strength, supplement vs control at the end of the intervention.
4. DOI 10.1007/s00394-016-1202-4 (PMC: PMC5486642). Todd JJ 2017, "Vitamin D3 supplementation using an oral spray solution resolves deficiency but has no effect on VO2 max in Gaelic footballers: results from a randomised, double-blind, placebo-controlled trial", European journal of nutrition.
   Outcome: muscle power (`muscle_power`). Result to assess: Vertical jump height, supplement vs control at the end of the intervention.
5. DOI 10.1038/s41598-018-32162-2 (PMC: PMC6138743). Slow S 2018, "Effect of adjunctive single high-dose vitamin D3 on outcome of community-acquired pneumonia in hospitalised adults: The VIDCAPS randomised controlled trial", Scientific reports.
   Outcome: all-cause mortality (`mortality_all_cause`). Result to assess: Death during 6-week follow-up, supplement vs control at the end of the intervention.
6. DOI 10.1038/s41598-026-38528-1 (PMC: PMC13022445). Gervasi M 2026, "Effects of vitamin D supplementation during autumn and winter on blood biomarkers and physical performance in runners and non runners", Scientific reports.
   Outcome: muscle strength (`muscle_strength`). Result to assess: MIF (non-runners); MIF (runners), supplement vs control at the end of the intervention.
7. DOI 10.1038/s41598-026-38528-1 (PMC: PMC13022445). Gervasi M 2026, "Effects of vitamin D supplementation during autumn and winter on blood biomarkers and physical performance in runners and non runners", Scientific reports.
   Outcome: muscle power (`muscle_power`). Result to assess: CMJ (non-runners); CMJ (runners), supplement vs control at the end of the intervention.
8. DOI 10.1080/15502783.2022.2046444 (PMC: PMC9116404). Hew-Butler T 2022, "Vitamin D supplementation and body composition changes in collegiate basketball players: a 12-week randomized control trial", Journal of the International Society of Sports Nutrition.
   Outcome: muscle power (`muscle_power`). Result to assess: Peak power, supplement vs control at the end of the intervention.
9. DOI 10.1080/15502783.2023.2258850 (PMC: PMC10540648). Zhang XL 2023, "Effect of vitamin D3 supplementation in winter on physical performance of university students: a one-month randomized controlled trial", Journal of the International Society of Sports Nutrition.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Right hand strength (RHS), supplement vs control at the end of the intervention.
10. DOI 10.1080/15502783.2023.2258850 (PMC: PMC10540648). Zhang XL 2023, "Effect of vitamin D3 supplementation in winter on physical performance of university students: a one-month randomized controlled trial", Journal of the International Society of Sports Nutrition.
   Outcome: muscle power (`muscle_power`). Result to assess: Vertical jump height, supplement vs control at the end of the intervention.
11. DOI 10.1080/15502783.2026.2718846 (PMC: PMC13573523). Sánchez-Gómez Á 2026, "Could creatine supplementation combined with physical rehabilitation accelerate return to play in athletes with patellar tendinopathy?", Journal of the International Society of Sports Nutrition.
   Outcome: lean body mass (`lean_body_mass`). Result to assess: Muscle mass (BIA), supplement vs control at the end of the intervention.
12. DOI 10.1080/15502783.2026.2718846 (PMC: PMC13573523). Sánchez-Gómez Á 2026, "Could creatine supplementation combined with physical rehabilitation accelerate return to play in athletes with patellar tendinopathy?", Journal of the International Society of Sports Nutrition.
   Outcome: muscle strength (`muscle_strength`). Result to assess: 5-RM knee extension, injured leg, supplement vs control at the end of the intervention.
13. DOI 10.1111/irv.12615 (PMC: PMC6379634). Loeb M 2019, "Effect of Vitamin D supplementation to reduce respiratory infections in children and adolescents in Vietnam: A randomized controlled trial", Influenza and other respiratory viruses.
   Outcome: acute respiratory infection (`respiratory_infection`). Result to assess: ≥1 RT-PCR confirmed viral infection; RT-PCR confirmed influenza A or B; RT-PCR confirmed non-influenza virus, supplement vs control at the end of the intervention.
14. DOI 10.1123/ijspp.2018-0084. Wyon MA 2019, "Effect of Vitamin D on Muscle Function and Injury in Elite Adolescent Dancers: A Randomized Double-Blind Study", International journal of sports physiology and performance.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Mid-thigh pull (male); Mid-thigh pull (female), supplement vs control at the end of the intervention.
15. DOI 10.1123/ijspp.2018-0084. Wyon MA 2019, "Effect of Vitamin D on Muscle Function and Injury in Elite Adolescent Dancers: A Randomized Double-Blind Study", International journal of sports physiology and performance.
   Outcome: muscle power (`muscle_power`). Result to assess: Countermovement jump (male); Countermovement jump (female); Hop height left (male); Hop height left (female); Hop height right (male); Hop height right (female); Depth jump (male); Depth jump (female); RSI (male); RSI (female), supplement vs control at the end of the intervention.
16. DOI 10.1136/bmj-2022-071230 (PMC: PMC9449358). Jolliffe DA 2022, "Effect of a test-and-treat approach to vitamin D supplementation on risk of all cause acute respiratory tract infection and covid-19: phase 3 randomised controlled trial (CORONAVIT)", BMJ (Clinical research ed.).
   Outcome: acute respiratory infection (`respiratory_infection`). Result to assess: ≥1 swab or doctor confirmed ARI (800 IU/day offer); ≥1 swab or doctor confirmed ARI (3200 IU/day offer), supplement vs control at the end of the intervention.
17. DOI 10.1136/bmjsem-2024-002019 (PMC: PMC11429360). Middelkoop K 2024, "Influence of vitamin D supplementation on muscle strength and exercise capacity in South African schoolchildren: secondary outcomes from a randomised controlled trial (ViDiKids)", BMJ open sport & exercise medicine.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Grip strength, supplement vs control at the end of the intervention.
18. DOI 10.1136/bmjsem-2024-002019 (PMC: PMC11429360). Middelkoop K 2024, "Influence of vitamin D supplementation on muscle strength and exercise capacity in South African schoolchildren: secondary outcomes from a randomised controlled trial (ViDiKids)", BMJ open sport & exercise medicine.
   Outcome: muscle power (`muscle_power`). Result to assess: Standing long jump, supplement vs control at the end of the intervention.
19. DOI 10.1186/s12986-015-0029-y (PMC: PMC4589960). Agergaard J 2015, "Does vitamin-D intake during resistance training improve the skeletal muscle hypertrophic and strength response in young and elderly men? - a randomized controlled trial", Nutrition & metabolism.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Isometric knee extension strength, % change (young); Isometric knee extension strength, % change (elderly), supplement vs control at the end of the intervention.
20. DOI 10.1371/journal.pone.0225600 (PMC: PMC6914329). Grimnes G 2019, "Four months vitamin D supplementation to vitamin D insufficient individuals does not improve muscular strength: A randomized controlled trial", PloS one.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Hip flexion; Biceps flexion; Pectoralis; Hand grip, supplement vs control at the end of the intervention.
21. DOI 10.1371/journal.pone.0353630 (PMC: PMC13372120). Fairman CM 2026, "Examining the feasibility and preliminary effects of resistance exercise training and creatine supplementation in individuals treated for colorectal cancer", PloS one.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Grip strength; Chest press; Leg extension, supplement vs control at the end of the intervention.
22. DOI 10.1371/journal.pone.0353630 (PMC: PMC13372120). Fairman CM 2026, "Examining the feasibility and preliminary effects of resistance exercise training and creatine supplementation in individuals treated for colorectal cancer", PloS one.
   Outcome: lean body mass (`lean_body_mass`). Result to assess: LST (DXA); ALM (DXA); ALM/height2 (DXA), supplement vs control at the end of the intervention.
23. DOI 10.2147/copd.s132117 (PMC: PMC5584776). Rafiq R 2017, "Effects of daily vitamin D supplementation on respiratory muscle strength and physical performance in vitamin D-deficient COPD patients: a pilot trial", International journal of chronic obstructive pulmonary disease.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Maximal hand grip strength; MIP (respiratory muscle); MEP (respiratory muscle), supplement vs control at the end of the intervention.
24. DOI 10.3390/jcm14238538 (PMC: PMC12692818). Osama M 2025, "Additional Benefits of Creatine Supplementation with Physical Therapy and Resistance Exercise in Knee Osteoarthritis: A Randomized Controlled Trial", Journal of clinical medicine.
   Outcome: muscle strength (`muscle_strength`). Result to assess: IMS knee flexion, symptomatic side; IMS knee extension, symptomatic side; IMS knee flexion, asymptomatic side; IMS knee extension, asymptomatic side, supplement vs control at the end of the intervention.
25. DOI 10.3390/jcm14238538 (PMC: PMC12692818). Osama M 2025, "Additional Benefits of Creatine Supplementation with Physical Therapy and Resistance Exercise in Knee Osteoarthritis: A Randomized Controlled Trial", Journal of clinical medicine.
   Outcome: lean body mass (`lean_body_mass`). Result to assess: Skeletal muscle mass; Segmental lean, right leg; Segmental lean, left leg, supplement vs control at the end of the intervention.
26. DOI 10.3390/nu11061295 (PMC: PMC6628052). Momosaki R 2019, "Vitamin D Supplementation and Post-Stroke Rehabilitation: A Randomized, Double-Blind, Placebo-Controlled Trial", Nutrients.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Hand grip strength, right; Hand grip strength, left, supplement vs control at the end of the intervention.
27. DOI 10.3390/nu16193356 (PMC: PMC11478703). Savolainen L 2024, "Vitamin D Supplementation Does Not Enhance Gains in Muscle Strength and Lean Body Mass or Influence Cardiorespiratory Fitness in Vitamin D-Insufficient Middle-Aged Men Engaged in Resistance Training", Nutrients.
   Outcome: muscle strength (`muscle_strength`). Result to assess: Leg press 1RM; Knee extension 1RM; Chest press 1RM; Triceps push-down 1RM; Biceps curl 1RM; Lateral pull-down 1RM; Seated row 1RM, supplement vs control at the end of the intervention.
