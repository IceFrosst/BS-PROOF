# RoB 2 assessments, batch 1 of 3: vitamin D trials (effect of assignment to intervention)

Of the ten results, eight could be assessed from full text. Six are at **some concerns**, two are at **high risk** (the Hew-Butler basketball trial, which used alternation rather than randomisation), and two (Gervasi 2026, items 6–7) are **not assessed** because the full text could not be retrieved.

## TL;DR
- The two D-Health results (items 1–2) and VIDCAPS mortality (item 5) are at some concerns. In each case missing outcome data drive the judgement, and for item 1 so does the non-prespecified, non-blinded binary PHQ-9 ≥10 analysis. Randomisation, blinding and outcome measurement were sound.
- The small sports trials are weaker. Todd 2017 (items 3–4) and Zhang 2023 (items 9–10) are at some concerns in three domains each. Hew-Butler 2022 (item 8) is at high risk: allocation was by alternating odd/even numbers adjusted for race, 5 of 23 players were missing at follow-up, and the trial was registered retrospectively.
- Gervasi 2026 (items 6–7) was not assessed. PMC, nature.com and PubMed all blocked or failed to load the full text, and a subagent's attempt also failed. A University of the Basque Country press release says some participants "took daily vitamin D supplements for eight weeks during the autumn and winter, while the others did not", which suggests an open-label design with an untreated control. Per the brief, no judgement is made from press material, the abstract or snippets.

## Key Findings

| Item | Trial / result | D1 | D2 | D3 | D4 | D5 | Overall |
|---|---|---|---|---|---|---|---|
| 1 | D-Health, PHQ-9 & PHQ-9≥10, year 5 | Low | Low | Some concerns | Low | Some concerns | Some concerns |
| 2 | D-Health, any fall over 3 months (diary) | Low | Low | Some concerns | Low | Low | Some concerns |
| 3 | Todd, L/R handgrip | Some concerns | Low | Some concerns | Low | Some concerns | Some concerns |
| 4 | Todd, vertical jump | Some concerns | Low | Some concerns | Low | Some concerns | Some concerns |
| 5 | VIDCAPS, death by 6 weeks | Low | Low | Some concerns | Low | Low | Some concerns |
| 6 | Gervasi, MIF | not assessed | | | | | not assessed |
| 7 | Gervasi, CMJ | not assessed | | | | | not assessed |
| 8 | Hew-Butler, peak power | High | Low | High | Some concerns | Some concerns | High |
| 9 | Zhang, right handgrip | Some concerns | Low | Low | Some concerns | Some concerns | Some concerns |
| 10 | Zhang, vertical jump | Some concerns | Low | Low | Some concerns | Some concerns | Some concerns |

## Details

**D-Health (items 1–2).** Allocation used computer-generated permuted blocks with an automated, hidden list, and the trial was double-blind with identical capsules.\[1\] Outcomes were self-reported by blinded participants, so domains 1, 2 and 4 are low.
- Item 1, missing data: Rahman et al. report that 20,487 participants (96%) contributed at least one PHQ-9, and 823 with no PHQ-9 at any survey were excluded. At year 5, though, about 15% of data are missing: Table 2 shows N = 9096 in the placebo arm, and 866 participants died. The mixed model assumes data are missing at random, and depression plausibly affects whether a survey is returned. Attrition was balanced across arms, so domain 3 is some concerns rather than high.
- Item 1, domain 5: the continuous PHQ-9 was pre-specified and its code was written blind.\[2\] The binary ≥10 analysis was "not pre-specified". Methods 2.7 also states, "Apart from one exploratory analysis (of PHQ‐9 score in binary form), we wrote analytical code for the current analysis blind to study group allocation". So domain 5 is some concerns.
- Item 2: the 3-month diary was kept mid-trial (mean 2.9 years after randomisation), not at the end of the intervention. 8.3% of sampled diaries were not returned.\[3\] Missingness was not associated with arm. The analysis was done blind to which coded group was active, so domain 5 is low.\[4\]

**Todd 2017 (items 3–4).** The sequence came from MINIM minimisation run by an independent manager, which counts as acceptable. However, the trial was "stratified by sex" yet ended up with 12/10 male/female participants in the vitamin D arm against 6/14 in the placebo arm.\[5\] The reported P = 0.857 is implausible for that split, and height, weight and fat-free mass index differed at baseline (P = 0.048, 0.009, 0.004). Because sex is prognostic for grip strength and jump height, domain 1 is some concerns.
- Domain 3: 7 of 42 participants were missing at follow-up (5 vs 2).\[6\] Multiple imputation assumed the data were missing completely at random, so domain 3 is some concerns.\[5\]
- Domain 5: the registration (NCT02278172) names "muscle function" only generically, and covariates were chosen from the data.\[7\] Domain 5 is some concerns.

**VIDCAPS (item 5).** Allocation was computer-generated, the pharmacy prepared identical tablets, and outcome assessors were blinded.\[8\]\[9\]\[10\] Death is objective, so domains 1 and 4 are low.
- Domain 3: 11 of 135 participants (8%) withdrew or were lost to follow-up with no vital status reported. That is more than the 5 deaths observed, so domain 3 is some concerns.\[10\]

**Hew-Butler 2022 (item 8).** Allocation by "alternating (odd and even) number distribution" with racial balancing is neither random nor concealed, so domain 1 is high.\[11\]\[12\] The consent form deposited with ISRCTN promised a "random number generator", which contradicts the paper.\[13\]
- Domain 3: one of the 5 dropouts was injured, which directly affects jump performance, so domain 3 is high.\[12\]
- Domain 4: only participants were blinded, so domain 4 is some concerns.\[12\]
- Domain 5: registration came retrospectively on 3 November 2020, so domain 5 is some concerns.\[11\]\[14\]

**Zhang 2023 (items 9–10).** The sequence was computer-generated, but concealment is not described.\[15\] The control was a "blank control group" with no placebo, which contradicts the claim that "All participants and researchers were blinded".\[16\] This matters for maximal-effort tests. No registration or protocol was found.

## Caveats
- I did not read the D-Health SAP; Rahman et al. describe it as "a pre‐specified statistical analysis plan (unpublished)". Domain 5 for items 1–2 relies on the papers' own statements.
- The ClinicalTrials.gov page for NCT02278172 and the ANZCTR record for VIDCAPS did not render. Registry content for Todd comes from a mirror (cdek.liu.edu).\[7\]
- For Hew-Butler and Zhang, the CONSORT figures were images and could not be read, so the arm-level distribution of dropouts is unknown.
- Todd and Zhang each carry three "some concerns" domains, and an assessor could escalate them to high overall. The default algorithm is kept and this is flagged in `override_note`.

```json
[
{"item":1,"doi":"10.1002/gps.5847","outcome":"depressive_symptoms","result_assessed":"PHQ-9 score (MMRM mean difference) and PHQ-9 ≥10 (OR) at year 5, vitamin D vs placebo","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC10108111/ (paper)","https://anzctr.org.au/Trial/Registration/TrialReview.aspx?ACTRN=12613000743763 (registry)"],
"answers":{
"1.1":{"answer":"Y","quote":"Using computer‐generated permuted block randomization (stratified by age, sex, and state of residence), participants were randomly allocated to either 60,000 IU of cholecalciferol (vitamin D3) or placebo in a 1:1 ratio.","source":"paper, Methods 2.2","reasoning":null},
"1.2":{"answer":"Y","quote":"The randomization process was automated and the assignment list was not visible to study staff or investigators.","source":"paper, Methods 2.2","reasoning":null},
"1.3":{"answer":"N","quote":"amongst those included, the vitamin D and placebo groups were well balanced in terms of baseline characteristics (Table 1).","source":"paper, Results","reasoning":null},
"2.1":{"answer":"N","quote":"All participants, staff, investigators, and analysts were blinded to study group allocation during the intervention.","source":"paper, Methods 2.7","reasoning":null},
"2.2":{"answer":"N","quote":"active and placebo gel capsules were identical in appearance","source":"paper, Methods 2.3","reasoning":null},
"2.3":{"answer":"NA"},"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"Y","quote":"Analyses followed the intention‐to‐treat principle; that is, we analysed participants according to the study group to which they were randomized.","source":"paper, Methods 2.9","reasoning":null},
"2.7":{"answer":"NA"},
"3.1":{"answer":"PN","quote":"Placebo (N = 9096)","source":"paper, Table 2, Year 5","reasoning":"About 85% of placebo participants had a year-5 PHQ-9; 866 died before the end of the intervention."},
"3.2":{"answer":"PN","quote":"To estimate the effect of vitamin D supplementation on the continuous PHQ‐9 score, we fitted a linear mixed model for repeated measures (MMRM).","source":"paper, Methods 2.9.1","reasoning":"MMRM assumes MAR; no MNAR sensitivity analysis."},
"3.3":{"answer":"PY","quote":"There were differences between those included and excluded from the analyses of PHQ‐9 score and antidepressant use (Table S2 in the supplement)","source":"paper, Results","reasoning":"Depressive symptoms plausibly reduce survey return."},
"3.4":{"answer":"PN","quote":"16,822 (79%; vitamin D, n = 8552; placebo, n = 8270) completed the trial","source":"paper, Results","reasoning":"Blinded participants and similar completion by arm."},
"4.1":{"answer":"N","quote":"The diagnostic validity of the PHQ‐9 is well‐established.","source":"paper, Methods 2.5","reasoning":null},
"4.2":{"answer":"N","quote":"We administered the PHQ‐9 at 1, 2, and 5 years after enrolment.","source":"paper, Methods 2.5","reasoning":"Same instrument and schedule in both arms."},
"4.3":{"answer":"N","quote":"Participants were notified of their randomization group allocation in March 2020 (i.e., after the intervention was complete)","source":"paper, Methods 2.7","reasoning":"Self-report by blinded participants."},
"4.4":{"answer":"NA"},"4.5":{"answer":"NA"},
"5.1":{"answer":"PN","quote":"In exploratory analyses that were not pre‐specified, we used logistic generalised MMRM to estimate the effect of vitamin D supplementation on clinically relevant depression (PHQ‐9 score ≥10)","source":"paper, Methods 2.9.1","reasoning":"Y for the continuous PHQ-9 (pre-specified SAP, code written blind). The binary result was not pre-specified and was the one analysis not coded blind."},
"5.2":{"answer":"PN","quote":"We administered the PHQ‐9 at 1, 2, and 5 years after enrolment.","source":"paper, Methods 2.5","reasoning":"All time points reported; standard cut-off."},
"5.3":{"answer":"PN","quote":"In pre‐specified sensitivity analyses for PHQ‐9 we additionally adjusted our MMRM models for baseline quality of life","source":"paper, Methods 2.9.3","reasoning":"Main model pre-specified; results null."}},
"domains":{"1":"low","2":"low","3":"some concerns","4":"low","5":"some concerns"},"overall":"some concerns",
"override_note":"Domain 5 would be low for the continuous PHQ-9 alone. Domain 3 could arguably be low given the very large blinded trial with balanced attrition; default retained."},

{"item":2,"doi":"10.1002/jcsm.12759","outcome":"falls","result_assessed":"Any fall over 3 months (diary; fully adjusted OR 1.07, 95% CI 0.84–1.36; 159/1045 vs 153/1048); diary kept mid-trial (mean 2.9 y)","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC8718069/ (paper)","https://anzctr.org.au/Trial/Registration/TrialReview.aspx?ACTRN=12613000743763 (registry)"],
"answers":{
"1.1":{"answer":"Y","quote":"We used computer‐generated permuted block randomization, stratified by age (60–64, 65–69, 70–74, 75 + years), sex and state of residence","source":"paper, Methods: Randomization","reasoning":null},
"1.2":{"answer":"Y","quote":"Study staff and investigators did not have access to the allocation sequence.","source":"paper, Methods: Randomization","reasoning":null},
"1.3":{"answer":"PN","quote":"there was very good balance between the study groups in the analytic populations, with the exception of small differences in BMI, time outdoors and physical activity for participants who completed diaries","source":"paper, Results","reasoning":"Compatible with chance; adjusted for."},
"2.1":{"answer":"N","quote":"the D‐Health Trial was a double‐blind, randomized, placebo‐controlled trial in older Australians.","source":"paper, Methods: Trial design","reasoning":null},
"2.2":{"answer":"N","quote":"Lipa Pharmaceuticals Pty. Ltd. manufactured the active and placebo gel capsules (identical in appearance).","source":"paper, Methods: Intervention","reasoning":null},
"2.3":{"answer":"NA"},"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"PY","quote":"Our analysis of the effect of vitamin D supplementation on falls followed a modified intention‐to‐treat approach because we excluded participants who were missing all outcome data","source":"paper, Statistical analyses","reasoning":"Analysed as randomised; exclusions only for missing outcome (domain 3)."},
"2.7":{"answer":"NA"},
"3.1":{"answer":"PN","quote":"Analyses of surveys and diaries included 15 416 (96.4%) and 2200 (91.7%) of participants, respectively","source":"paper, Results","reasoning":"The fully adjusted model used 2093 (about 87%); that missing share is large relative to the 15% event risk."},
"3.2":{"answer":"PN","quote":"From the sample of falls diary participants, we excluded anyone who did not return a diary.","source":"paper, Eligibility for current analyses","reasoning":"No imputation or sensitivity analysis."},
"3.3":{"answer":"PY","quote":"Although some baseline characteristics differed between those who were and were not included in analyses (Table S2)","source":"paper, Results","reasoning":"Frailty or falls could affect diary return."},
"3.4":{"answer":"PN","quote":"Treatment allocation was not associated with being excluded (randomized to vitamin D [included vs. excluded]: 50% vs. 46% for both surveys [P = 0.08] and diaries [P = 0.2]).","source":"paper, Results","reasoning":"Blinded; balanced by arm."},
"4.1":{"answer":"N","quote":"For 3 months, participants recorded whether they had fallen on each day.","source":"paper, Falls diaries","reasoning":"Prospective daily diary."},
"4.2":{"answer":"N","quote":"We sampled within strata defined by randomization group, age, sex and state","source":"paper, Falls diaries","reasoning":"Identical procedure in both arms."},
"4.3":{"answer":"N","quote":"In this way, blinding was maintained for this analysis and for the trial overall.","source":"paper, Sample size and blinding","reasoning":"Self-report by blinded participants."},
"4.4":{"answer":"NA"},"4.5":{"answer":"NA"},
"5.1":{"answer":"PY","quote":"Study arms were randomly mapped to 0 and 1, and new person identification codes were generated. After the main results were finalized, the authors were advised which of Group 0 and Group 1 was the placebo group.","source":"paper, Sample size and blinding","reasoning":"'Falls is one of many pre‐specified tertiary outcomes'; 'Most analyses were pre‐specified'; analysis was blind."},
"5.2":{"answer":"PN","quote":"(3) falling at least once while keeping a falls diary","source":"paper, Secondary outcomes","reasoning":"Listed outcome."},
"5.3":{"answer":"PN","quote":"Analyses of diary data were additionally adjusted for baseline body mass index (BMI), physical activity and time outdoors, because these variables showed some imbalance between randomization groups","source":"paper, Statistical analyses","reasoning":"Chosen blind to which arm was active; minimally adjusted estimates are also reported (Table S7)."}},
"domains":{"1":"low","2":"low","3":"some concerns","4":"low","5":"low"},"overall":"some concerns",
"override_note":"Diary kept at about 2.9 years, not at the end of the 5-year intervention."},

{"item":3,"doi":"10.1007/s00394-016-1202-4","outcome":"muscle_strength","result_assessed":"Left and right average handgrip strength (kg), week 12, ANCOVA (P = 0.146; 0.266)","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC5486642/ (paper)","https://d-nb.info/1094903485/34 (paper PDF, Tables 1–2)","http://www.cdek.liu.edu/trial/NCT02278172/ (mirror of NCT02278172)"],
"answers":{
"1.1":{"answer":"Y","quote":"An independent clinical trials manager used MINIM software [32] to randomise recruited athletes into vitamin D (VD) or placebo (PL) groups, stratified by sex and with an allocation ratio of 1:1.","source":"paper, Supplements and compliance","reasoning":"Minimisation accepted as equivalent to randomisation."},
"1.2":{"answer":"PY","quote":"An independent clinical trials manager used MINIM software [32] to randomise recruited athletes","source":"paper, Supplements and compliance","reasoning":"Independent allocator implies concealment."},
"1.3":{"answer":"PY","quote":"There was no significant difference in the ratio of male to female subjects between groups (males n = 12 and females n = 10 VD; males n = 6 and females n = 14 PL) P = 0.857.","source":"paper, Results","reasoning":"A 12/10 vs 6/14 split is implausible under sex stratification and inconsistent with the P value; height, weight and FFMI differed (Table 1)."},
"2.1":{"answer":"N","quote":"All subjects and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, Supplements and compliance","reasoning":null},
"2.2":{"answer":"N","quote":"an oral spray solution that did not contain vitamin D but was identical in appearance, smell, taste and from the same brand","source":"paper, Supplements and compliance","reasoning":null},
"2.3":{"answer":"NA"},"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"Y","quote":"analyses were conducted using the intention-to-treat (ITT) principle thereby including all athletes randomised at baseline (n = 42)","source":"paper, Statistical analysis","reasoning":null},
"2.7":{"answer":"NA"},
"3.1":{"answer":"N","quote":"A total of 7 footballers were absent to follow-up (n = 5 VD and n = 2 PL) due to sun holidays or illness unrelated to the intervention.","source":"paper, Results","reasoning":"35/42 observed."},
"3.2":{"answer":"PN","quote":"Missing data for physical and biochemical measures were deemed to be missing completely at random, owing to injury or illness unrelated to the intervention, justifying the use of multiple imputation.","source":"paper, Statistical analysis","reasoning":"Assumption, not evidence."},
"3.3":{"answer":"PY","quote":"A total of 7 athletes were lost to follow-up owing to illness (n = 1) unrelated to the intervention, sun holiday (n = 1) or no longer wishing to participate (n = 5).","source":"paper, Fig. 1 legend","reasoning":"5 unexplained withdrawals."},
"3.4":{"answer":"PN","quote":"Use of ITT did not change the outcome of the study when compared with per protocol analysis.","source":"paper, Results","reasoning":"The stated reasons are not obviously strength-driven."},
"4.1":{"answer":"N","quote":"Average handgrip strength (kg) was measured using a dynamometer assembled at handgrip position 2 as default","source":"paper, Skeletal muscle function","reasoning":null},
"4.2":{"answer":"N","quote":"Footballers held the device alongside their body and gripped maximally a total of 3 times.","source":"paper, Skeletal muscle function","reasoning":"Same protocol in both arms."},
"4.3":{"answer":"N","quote":"All subjects and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, Supplements and compliance","reasoning":null},
"4.4":{"answer":"NA"},"4.5":{"answer":"NA"},
"5.1":{"answer":"PN","quote":"Secondary aims are to determine if vitamin D3 supplementation impacts on measures of muscle function, lung function, body composition, immune function and the self-reported incidence of upper respiratory tract infection.","source":"registry NCT02278172 (cdek mirror)","reasoning":"Generic registration; no SAP."},
"5.2":{"answer":"PN","quote":"Average handgrip strength was calculated for analysis.","source":"paper, Skeletal muscle function","reasoning":"Both hands reported."},
"5.3":{"answer":"PN","quote":"Prognostic covariates were selected a priori for each model based upon evidence of a significant interaction between the covariate and dependent variable in question","source":"paper, Statistical analysis","reasoning":"Data-driven covariates, but null results and ITT/PP agree."}},
"domains":{"1":"some concerns","2":"low","3":"some concerns","4":"low","5":"some concerns"},"overall":"some concerns",
"override_note":"Three some-concerns domains; overall high would be defensible. Default retained."},

{"item":4,"doi":"10.1007/s00394-016-1202-4","outcome":"muscle_power","result_assessed":"Vertical (countermovement) jump height (cm), week 12, ANCOVA (P = 0.797)","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC5486642/ (paper)","https://d-nb.info/1094903485/34 (paper PDF)","http://www.cdek.liu.edu/trial/NCT02278172/ (mirror of NCT02278172)"],
"answers":{
"1.1":{"answer":"Y","quote":"An independent clinical trials manager used MINIM software [32] to randomise recruited athletes","source":"paper, Supplements and compliance","reasoning":"Minimisation."},
"1.2":{"answer":"PY","quote":"An independent clinical trials manager used MINIM software [32] to randomise recruited athletes","source":"paper, Supplements and compliance","reasoning":"Independent allocator."},
"1.3":{"answer":"PY","quote":"There was no significant difference in the ratio of male to female subjects between groups (males n = 12 and females n = 10 VD; males n = 6 and females n = 14 PL) P = 0.857.","source":"paper, Results","reasoning":"Sex imbalance despite stratification; sex is prognostic for jump height."},
"2.1":{"answer":"N","quote":"All subjects and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, Supplements and compliance","reasoning":null},
"2.2":{"answer":"N","quote":"an oral spray solution that did not contain vitamin D but was identical in appearance, smell, taste and from the same brand","source":"paper, Supplements and compliance","reasoning":null},
"2.3":{"answer":"NA"},"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"Y","quote":"analyses were conducted using the intention-to-treat (ITT) principle thereby including all athletes randomised at baseline (n = 42)","source":"paper, Statistical analysis","reasoning":null},
"2.7":{"answer":"NA"},
"3.1":{"answer":"N","quote":"A total of 7 footballers were absent to follow-up (n = 5 VD and n = 2 PL) due to sun holidays or illness unrelated to the intervention.","source":"paper, Results","reasoning":null},
"3.2":{"answer":"PN","quote":"Missing data for physical and biochemical measures were deemed to be missing completely at random, owing to injury or illness unrelated to the intervention, justifying the use of multiple imputation.","source":"paper, Statistical analysis","reasoning":"Assumption, not evidence."},
"3.3":{"answer":"PY","quote":"A total of 7 athletes were lost to follow-up owing to illness (n = 1) unrelated to the intervention, sun holiday (n = 1) or no longer wishing to participate (n = 5).","source":"paper, Fig. 1 legend","reasoning":"Unexplained withdrawals."},
"3.4":{"answer":"PN","quote":"Use of ITT did not change the outcome of the study when compared with per protocol analysis.","source":"paper, Results","reasoning":"Reasons not obviously outcome-driven."},
"4.1":{"answer":"N","quote":"Vertical jump height (cm) was measured using a calibrated electronic jump mat (FSL Electronics Ltd, Cookstown, UK).","source":"paper, Skeletal muscle function","reasoning":null},
"4.2":{"answer":"N","quote":"Footballers performed a counter-movement jump a total of 3 times, with best recorded jump height used for statistical analysis","source":"paper, Skeletal muscle function","reasoning":"Same protocol in both arms."},
"4.3":{"answer":"N","quote":"All subjects and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, Supplements and compliance","reasoning":null},
"4.4":{"answer":"NA"},"4.5":{"answer":"NA"},
"5.1":{"answer":"PN","quote":"Secondary aims are to determine if vitamin D3 supplementation impacts on measures of muscle function","source":"registry NCT02278172 (cdek mirror)","reasoning":"Generic registration; no SAP."},
"5.2":{"answer":"PN","quote":"with best recorded jump height used for statistical analysis","source":"paper, Skeletal muscle function","reasoning":"Rule stated in the Methods."},
"5.3":{"answer":"PN","quote":"Prognostic covariates were selected a priori for each model based upon evidence of a significant interaction between the covariate and dependent variable in question","source":"paper, Statistical analysis","reasoning":"Null result; ITT/PP agree."}},
"domains":{"1":"some concerns","2":"low","3":"some concerns","4":"low","5":"some concerns"},"overall":"some concerns",
"override_note":"Three some-concerns domains; overall high would be defensible. Default retained."},

{"item":5,"doi":"10.1038/s41598-018-32162-2","outcome":"mortality_all_cause","result_assessed":"Death during 6-week follow-up: 3/60 (5%) vitamin D vs 2/57 (4%) placebo","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC6138743/ (paper)","ACTRN12613000582752 (ANZCTR; record not rendered)"],
"answers":{
"1.1":{"answer":"Y","quote":"Participants were assigned using computer-generated randomisation to receive treatment with either a single oral dose of 200,000 IU vitamin D3 or placebo.","source":"paper, Randomisation and masking","reasoning":null},
"1.2":{"answer":"Y","quote":"The randomisation process and bottling of tablets were performed by Christchurch Hospital Pharmacy under the direction of the study biostatistician (J.P.) to ensure those assessing eligibility (including outcome assessors) or administering the intervention were blinded to treatment allocation.","source":"paper, Randomisation and masking","reasoning":null},
"1.3":{"answer":"PN","quote":"The study treatment groups were evenly balanced on all characteristics except for pleural effusion.","source":"paper, Results","reasoning":"Single imbalance compatible with chance."},
"2.1":{"answer":"N","quote":"Both the vitamin D3 and placebo tablets were sourced from Tishcon Corp (NY, USA) and were identical in appearance.","source":"paper, Randomisation and masking","reasoning":null},
"2.2":{"answer":"N","quote":"to ensure those assessing eligibility (including outcome assessors) or administering the intervention were blinded to treatment allocation.","source":"paper, Randomisation and masking","reasoning":null},
"2.3":{"answer":"NA"},"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"PN","quote":"Only eligible participants that completed or died within the 6 week follow-up period were included in the primary analysis on a modified intention to treat basis.","source":"paper, Statistical analysis","reasoning":"7 randomised participants excluded as 'ineligible on review'."},
"2.7":{"answer":"PN","quote":"A full intention to treat analysis using all randomised participants (n = 68 vitamin D; n = 67 placebo) did not materially alter the findings.","source":"paper, Results","reasoning":"5% excluded by blinded review."},
"3.1":{"answer":"PN","quote":"Of the 135 participants randomised to treatment, 112 (83%) completed the study, 5 (4%) died during follow-up (3 vitamin D group; 2 placebo group), 11 (8%) withdrew or were lost to follow-up and 7 (5%) were excluded","source":"paper, Results","reasoning":"Vital status unknown for 11 participants, more than the 5 deaths."},
"3.2":{"answer":"PN","quote":"All participants that completed the study or died within the 6 week follow-up period (n = 117) were included in a modified intention-to-treat analysis.","source":"paper, Results","reasoning":"No robustness analysis for mortality."},
"3.3":{"answer":"PY","quote":"11 (8%) withdrew or were lost to follow-up","source":"paper, Results","reasoning":"Loss could be linked to deterioration."},
"3.4":{"answer":"PN","quote":"Clinical data including routine physiological, haematological and biochemical information, length of stay, mortality, intensive care unit admission, antimicrobial therapy and readmission to hospital between study enrolment and the 6 week follow-up period were collected from patient hospital records.","source":"paper, Study procedures","reasoning":"Record-based death capture; blinded, similar attrition (8/68 vs 10/67)."},
"4.1":{"answer":"N","quote":"mortality within the 6 week follow-up period","source":"paper, Study procedures","reasoning":"Objective."},
"4.2":{"answer":"N","quote":"were collected from patient hospital records","source":"paper, Study procedures","reasoning":"Same in both arms."},
"4.3":{"answer":"PN","quote":"to ensure those assessing eligibility (including outcome assessors) or administering the intervention were blinded to treatment allocation.","source":"paper, Randomisation and masking","reasoning":null},
"4.4":{"answer":"NA"},"4.5":{"answer":"NA"},
"5.1":{"answer":"PY","quote":"was registered with the Australia New Zealand Clinical Trials Registry, http://www.anzctr.org.au (ACTRN12613000582752) on May 24th, 2013.","source":"paper, Study design and participants","reasoning":"Prospective registration; protocol in supplement; mortality a listed secondary endpoint."},
"5.2":{"answer":"N","quote":"Secondary end-points were length of hospital stay, admission to intensive care, mortality within the 6 week follow-up period","source":"paper, Study procedures","reasoning":"Single definition."},
"5.3":{"answer":"PN","quote":"Death during 6 week follow-up3 (5)2 (4)","source":"paper, Table 2","reasoning":"Raw counts."}},
"domains":{"1":"low","2":"low","3":"some concerns","4":"low","5":"low"},"overall":"some concerns",
"override_note":"Only 5 deaths: the problem is imprecision, not bias."},

{"item":6,"doi":"10.1038/s41598-026-38528-1","outcome":"muscle_strength","result_assessed":"MIF (non-runners); MIF (runners) — NOT ASSESSED","full_text_read":false,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC13022445/ (blocked)","https://www.nature.com/articles/s41598-026-38528-1 (client error)"],
"answers":{"1.1":{"answer":null,"reasoning":"not assessed: full text not accessible"},"1.2":{"answer":null,"reasoning":"not assessed"},"1.3":{"answer":null,"reasoning":"not assessed"},"2.1":{"answer":null,"reasoning":"not assessed"},"2.2":{"answer":null,"reasoning":"not assessed"},"2.3":{"answer":null,"reasoning":"not assessed"},"2.4":{"answer":null,"reasoning":"not assessed"},"2.5":{"answer":null,"reasoning":"not assessed"},"2.6":{"answer":null,"reasoning":"not assessed"},"2.7":{"answer":null,"reasoning":"not assessed"},"3.1":{"answer":null,"reasoning":"not assessed"},"3.2":{"answer":null,"reasoning":"not assessed"},"3.3":{"answer":null,"reasoning":"not assessed"},"3.4":{"answer":null,"reasoning":"not assessed"},"4.1":{"answer":null,"reasoning":"not assessed"},"4.2":{"answer":null,"reasoning":"not assessed"},"4.3":{"answer":null,"reasoning":"not assessed"},"4.4":{"answer":null,"reasoning":"not assessed"},"4.5":{"answer":null,"reasoning":"not assessed"},"5.1":{"answer":null,"reasoning":"not assessed"},"5.2":{"answer":null,"reasoning":"not assessed"},"5.3":{"answer":null,"reasoning":"not assessed"}},
"domains":{"1":null,"2":null,"3":null,"4":null,"5":null},"overall":null,
"override_note":"Snippets only: 'exploratory open study', unsupplemented control (no placebo), 45 'randomized into four groups' (runner status not randomised). The abstract says 'maximal isometric force showed a trend toward improvement in supplemented subjects (p = 0.056)'. Not used for judgement."},

{"item":7,"doi":"10.1038/s41598-026-38528-1","outcome":"muscle_power","result_assessed":"CMJ (non-runners); CMJ (runners) — NOT ASSESSED","full_text_read":false,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC13022445/ (blocked)","https://www.nature.com/articles/s41598-026-38528-1 (client error)"],
"answers":{"1.1":{"answer":null,"reasoning":"not assessed: full text not accessible"},"1.2":{"answer":null,"reasoning":"not assessed"},"1.3":{"answer":null,"reasoning":"not assessed"},"2.1":{"answer":null,"reasoning":"not assessed"},"2.2":{"answer":null,"reasoning":"not assessed"},"2.3":{"answer":null,"reasoning":"not assessed"},"2.4":{"answer":null,"reasoning":"not assessed"},"2.5":{"answer":null,"reasoning":"not assessed"},"2.6":{"answer":null,"reasoning":"not assessed"},"2.7":{"answer":null,"reasoning":"not assessed"},"3.1":{"answer":null,"reasoning":"not assessed"},"3.2":{"answer":null,"reasoning":"not assessed"},"3.3":{"answer":null,"reasoning":"not assessed"},"3.4":{"answer":null,"reasoning":"not assessed"},"4.1":{"answer":null,"reasoning":"not assessed"},"4.2":{"answer":null,"reasoning":"not assessed"},"4.3":{"answer":null,"reasoning":"not assessed"},"4.4":{"answer":null,"reasoning":"not assessed"},"4.5":{"answer":null,"reasoning":"not assessed"},"5.1":{"answer":null,"reasoning":"not assessed"},"5.2":{"answer":null,"reasoning":"not assessed"},"5.3":{"answer":null,"reasoning":"not assessed"}},
"domains":{"1":null,"2":null,"3":null,"4":null,"5":null},"overall":null,
"override_note":"Full text not retrieved. The abstract (Gervasi et al., Sci Rep 2026) says: 'No significant changes were found in VO₂max or countermovement jump (p > 0.05)'."},

{"item":8,"doi":"10.1080/15502783.2022.2046444","outcome":"muscle_power","result_assessed":"Change in peak power (W) from vertical jump, 12 weeks: −127.4 ± 335.4 (D3, n = 10) vs 50.9 ± 209.2 (placebo, n = 8)","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC9116404/ (paper)","https://www.isrctn.com/editorial/retrieveFile/76bafab6-b837-47f2-a5f1-0fa1b3b97201/39000 (ISRCTN14155111 consent file)"],
"answers":{
"1.1":{"answer":"N","quote":"The randomization of subjects utilized an alternating (odd and even) number distribution, while ensuring that a racial balance between African American and Caucasian players existed between the two supplement groups, during the randomization process.","source":"paper, Materials and methods","reasoning":"Alternation with adjustment is not random."},
"1.2":{"answer":"N","quote":"we should have performed a block randomization to address the racial disparities within our (odd/even) randomization process","source":"paper, Limitations","reasoning":"Predictable, manipulated sequence."},
"1.3":{"answer":"PN","quote":"Pre-Peak Power (W)5889.9 ± 1307.55997.5 ± 1016.8","source":"paper, Table 1","reasoning":"Similar baseline values (completers only)."},
"2.1":{"answer":"N","quote":"Players were then randomized (single-blind, with participants blinded to the intervention)","source":"paper, Materials and methods","reasoning":null},
"2.2":{"answer":"Y","quote":"Researchers brought the supplements in (labeled) plastic cups to the weight-training room and dispensed them after completion of Monday's workout.","source":"paper, Materials and methods","reasoning":"Only participants were blinded."},
"2.3":{"answer":"PN","quote":"Weekly supplementation was supervised by the research team over a 12-week period.","source":"paper, Materials and methods","reasoning":"No trial-context deviations reported."},
"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"PY","quote":"Thus, 18 players completed the trial with a full data set, including 10 males and 8 females","source":"paper, Results","reasoning":"Analysed as allocated; missingness handled in domain 3."},
"2.7":{"answer":"NA"},
"3.1":{"answer":"N","quote":"Five players (two females) did not complete post-testing: one was injured, two were unable to donate blood, and two did not return (one left the team).","source":"paper, Results","reasoning":"18/23 (78%)."},
"3.2":{"answer":"N","quote":"Thus, 18 players completed the trial with a full data set","source":"paper, Results","reasoning":"Complete-case only."},
"3.3":{"answer":"Y","quote":"one was injured","source":"paper, Results","reasoning":"Injury affects jump performance."},
"3.4":{"answer":"PY","quote":"one was injured, two were unable to donate blood, and two did not return (one left the team)","source":"paper, Results","reasoning":"Outcome-related dropout; arm distribution not reported; n = 18."},
"4.1":{"answer":"N","quote":"A standing vertical jump test was performed, using a vertec. The highest of three attempts was recorded and converted to Peak Power output using the following equation","source":"paper, Performance","reasoning":null},
"4.2":{"answer":"N","quote":"The following tests were performed pre- and post-intervention.","source":"paper, Materials and methods","reasoning":"Same test in both arms."},
"4.3":{"answer":"Y","quote":"single-blind, with participants blinded to the intervention","source":"paper, Materials and methods","reasoning":"Researchers dispensing supplements also tested."},
"4.4":{"answer":"PY","quote":"The highest of three attempts was recorded","source":"paper, Performance","reasoning":"Vertec reading and encouragement could be influenced."},
"4.5":{"answer":"PN","quote":"There were no significant differences in peak power (i.e. performance) between the Vitamin D3 versus placebo supplement groups.","source":"paper, Results 3.3","reasoning":"No direction favouring the hypothesis."},
"5.1":{"answer":"N","quote":"The study protocol was registered (retroactively) as identifier International Standard Randomized Controlled Trials Number (ISRCTN) #14,155,111.","source":"paper, Materials and methods","reasoning":"Registered 3 Nov 2020, after the trial; the ISRCTN consent file describes a different design."},
"5.2":{"answer":"PN","quote":"converted to Peak Power output using the following equation: peak power (watts) = 60.7 × (jump height [cm]) + 45.3 × (body mass [kg]) – 2055.","source":"paper, Performance","reasoning":"Only derived peak power reported; null."},
"5.3":{"answer":"PN","quote":"A repeated-measures ANOVA was used to assess significant differences between Groups (Vitamin D3 vs. placebo) over Time","source":"paper, Statistics","reasoning":"Simple analyses; null."}},
"domains":{"1":"high","2":"low","3":"high","4":"some concerns","5":"some concerns"},"overall":"high",
"override_note":null},

{"item":9,"doi":"10.1080/15502783.2023.2258850","outcome":"muscle_strength","result_assessed":"Right handgrip strength (RHS), month 1, vitamin D3 1000 IU/d vs blank control","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC10540648/ (paper)"],
"answers":{
"1.1":{"answer":"Y","quote":"Randomization was performed by a random computer process.","source":"paper, 2.5 Statistical analysis","reasoning":null},
"1.2":{"answer":"NI","quote":null,"source":null,"reasoning":"No concealment described; no registry or protocol found."},
"1.3":{"answer":"N","quote":"There was no significant difference in age, height, weight, BMI, bone turnover indicators, physical performance indicators, hemoglobin-related parameters, fatigue-related indicators, and lipid metabolism-related parameters at baseline (p > 0.05).","source":"paper, Results 3.1","reasoning":null},
"2.1":{"answer":"PY","quote":"Eligible participants were randomized by a stratified random sample (based on major specificity) into two groups: 1000 IU/d of oral vitamin D3 (intervention group) and blank control group.","source":"paper, 2.2 Study design","reasoning":"No placebo, so the blinding claim is implausible."},
"2.2":{"answer":"PY","quote":"All participants and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, 2.2 Study design","reasoning":"Untreated control."},
"2.3":{"answer":"PN","quote":"Throughout the study, participants were instructed to maintain their daily physical activity and not to modify their lifestyle.","source":"paper, 2.4","reasoning":"No deviations reported."},
"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"PY","quote":"One hundred and seventeen subjects (56 interventions and 61 controls) with a mean 25(OH)D of 19.2 ± 7.8 ng/mL were analyzed in the study","source":"paper, Results 3.1","reasoning":"Analysed as allocated."},
"2.7":{"answer":"NA"},
"3.1":{"answer":"PY","quote":"Among studied participants, 117 (93.6%) completed blood, vertical jump, hand grip, FVC, and FEV1 analysis (vitamin D group n = 56 and control n = 61).","source":"paper, Figure 1 legend","reasoning":"About 6% missing; the abstract inconsistently calls 117 the randomised number."},
"3.2":{"answer":"NA"},"3.3":{"answer":"NA"},"3.4":{"answer":"NA"},
"4.1":{"answer":"N","quote":"Handgrip strength (RHS) (kg) was measured using a hand-held dynamometer (Jamar Plus+, Patterson Medical, Warrenville, IL, China).","source":"paper, 2.3","reasoning":null},
"4.2":{"answer":"N","quote":"Participants held the device next to their body and grasped it maximally for a total of three times.","source":"paper, 2.3","reasoning":"Same protocol in both arms."},
"4.3":{"answer":"PY","quote":"1000 IU/d of oral vitamin D3 (intervention group) and blank control group","source":"paper, 2.2","reasoning":"Effort test co-determined by aware participants; blinding claim inconsistent."},
"4.4":{"answer":"PY","quote":"grasped it maximally for a total of three times","source":"paper, 2.3","reasoning":"Effort-dependent."},
"4.5":{"answer":"PN","quote":"However, vitamin D3 supplementation did not significantly impact the physical performance","source":"paper, Abstract","reasoning":"No expectation-driven benefit."},
"5.1":{"answer":"NI","quote":null,"source":null,"reasoning":"No registration or protocol cited or found; only ethics approval (SUDA20211117A01)."},
"5.2":{"answer":"PN","quote":"The maximum handgrip strength was calculated for the analysis.","source":"paper, 2.3","reasoning":"Rule stated."},
"5.3":{"answer":"PN","quote":"A repeated measure analysis of variance (ANCOVA) was used to evaluate the interaction effect for group by time. Differences in outcomes over time between groups were measured using the Mann–Whitney U-test.","source":"paper, 2.5","reasoning":"Both analyses reported; null."}},
"domains":{"1":"some concerns","2":"low","3":"low","4":"some concerns","5":"some concerns"},"overall":"some concerns",
"override_note":"Three some-concerns domains; overall high would be defensible. Default retained."},

{"item":10,"doi":"10.1080/15502783.2023.2258850","outcome":"muscle_power","result_assessed":"Vertical jump height (VJH), month 1, vitamin D3 1000 IU/d vs blank control","full_text_read":true,
"sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC10540648/ (paper)"],
"answers":{
"1.1":{"answer":"Y","quote":"Randomization was performed by a random computer process.","source":"paper, 2.5","reasoning":null},
"1.2":{"answer":"NI","quote":null,"source":null,"reasoning":"No concealment described; no registry or protocol found."},
"1.3":{"answer":"N","quote":"There was no significant difference in age, height, weight, BMI, bone turnover indicators, physical performance indicators, hemoglobin-related parameters, fatigue-related indicators, and lipid metabolism-related parameters at baseline (p > 0.05).","source":"paper, Results 3.1","reasoning":null},
"2.1":{"answer":"PY","quote":"1000 IU/d of oral vitamin D3 (intervention group) and blank control group.","source":"paper, 2.2","reasoning":"No placebo."},
"2.2":{"answer":"PY","quote":"All participants and researchers were blinded to the allocations until completion of the study and subsequent data analysis.","source":"paper, 2.2","reasoning":"Implausible with an untreated control."},
"2.3":{"answer":"PN","quote":"Throughout the study, participants were instructed to maintain their daily physical activity and not to modify their lifestyle.","source":"paper, 2.4","reasoning":"No deviations reported."},
"2.4":{"answer":"NA"},"2.5":{"answer":"NA"},
"2.6":{"answer":"PY","quote":"One hundred and seventeen subjects (56 interventions and 61 controls) with a mean 25(OH)D of 19.2 ± 7.8 ng/mL were analyzed in the study","source":"paper, Results 3.1","reasoning":null},
"2.7":{"answer":"NA"},
"3.1":{"answer":"PY","quote":"Among studied participants, 117 (93.6%) completed blood, vertical jump, hand grip, FVC, and FEV1 analysis (vitamin D group n = 56 and control n = 61).","source":"paper, Figure 1 legend","reasoning":"About 6% missing."},
"3.2":{"answer":"NA"},"3.3":{"answer":"NA"},"3.4":{"answer":"NA"},
"4.1":{"answer":"N","quote":"Vertical jump height (VJH) (cm) was measured using a calibrated electronic jump mat (Beijing Xindong Huateng Sports Equipment Co. Ltd, Beijing, China).","source":"paper, 2.3","reasoning":null},
"4.2":{"answer":"N","quote":"Participants performed three adversarial movement jumps and the best recorded jump height was taken for analysis.","source":"paper, 2.3","reasoning":"Same protocol in both arms."},
"4.3":{"answer":"PY","quote":"1000 IU/d of oral vitamin D3 (intervention group) and blank control group","source":"paper, 2.2","reasoning":"Participants aware; effort-dependent test."},
"4.4":{"answer":"PY","quote":"the best recorded jump height was taken for analysis","source":"paper, 2.3","reasoning":"Motivation can alter maximal jumps."},
"4.5":{"answer":"PN","quote":"However, vitamin D3 intervention was not sufficient to improve physical performance.","source":"paper, Abstract","reasoning":"No expectation effect evident."},
"5.1":{"answer":"NI","quote":null,"source":null,"reasoning":"No registration or protocol found."},
"5.2":{"answer":"PN","quote":"the best recorded jump height was taken for analysis","source":"paper, 2.3","reasoning":"Rule stated."},
"5.3":{"answer":"PN","quote":"A repeated measure analysis of variance (ANCOVA) was used to evaluate the interaction effect for group by time. Differences in outcomes over time between groups were measured using the Mann–Whitney U-test.","source":"paper, 2.5","reasoning":"Both reported; null."}},
"domains":{"1":"some concerns","2":"low","3":"low","4":"some concerns","5":"some concerns"},"overall":"some concerns",
"override_note":"Three some-concerns domains; overall high would be defensible. Default retained."}
]
```

## Sources

1. [Effect of vitamin D supplementation on depression in older Australian adults - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10108111)
2. [Effect of vitamin D supplementation on depression in older Australian adults : Find an Expert : The University of Melbourne](https://findanexpert.unimelb.edu.au/scholarlywork/1728172-effect-of-vitamin-d-supplementation-on-depression-in-older-australian-adults)
3. [Vitamin D supplementation and risk of falling: outcomes from the randomized, placebo‐controlled D‐Health Trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC8718069/)
4. [Vitamin D supplementation and risk of falling: outcomes from the randomized, placebo‐controlled D‐Health Trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC8718069)
5. [Vitamin D3 supplementation using an oral spray solution resolves deficiency but has no effect on VO2 max in Gaelic footballers: results from a randomised, double-blind, placebo-controlled trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC5486642)
6. [Vitamin D3 supplementation using an oral spray solution resolves deficiency but has no effect on VO2 max in Gaelic footballers: results from a randomised, double-blind, placebo-controlled trial](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5486642/)
7. [Trial](http://www.cdek.liu.edu/trial/NCT02278172/)
8. [1 SCieNtifiC REports](https://www.nature.com/articles/s41598-018-32162-2.pdf)
9. [Effect of adjunctive single high-dose vitamin D3 on outcome of community-acquired pneumonia in hospitalised adults: The VIDCAPS randomised controlled trial](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6138743/)
10. <https://pmc.ncbi.nlm.nih.gov/articles/PMC6138743>
11. [Full article: Vitamin D supplementation and body composition changes in collegiate basketball players: a 12-week randomized control trial](https://www.tandfonline.com/doi/full/10.1080/15502783.2022.2046444)
12. <https://pmc.ncbi.nlm.nih.gov/articles/PMC9116404>
13. [Protocol ID: IRBNet#: 922734 Consent Version Date: July 24, 2017 Page 1 of 6](https://www.isrctn.com/editorial/retrieveFile/76bafab6-b837-47f2-a5f1-0fa1b3b97201/39000)
14. [Association of Vitamin D With Stress Fractures: A Retrospective Cohort Study](https://www.researchgate.net/publication/282344911_Association_of_Vitamin_D_With_Stress_Fractures_A_Retrospective_Cohort_Study)
15. [Effect of vitamin D3 supplementation in winter on physical performance of university students: a one-month randomized controlled trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10540648/)
16. [Effect of vitamin D3 supplementation in winter on physical performance of university students: a one-month randomized controlled trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10540648)
