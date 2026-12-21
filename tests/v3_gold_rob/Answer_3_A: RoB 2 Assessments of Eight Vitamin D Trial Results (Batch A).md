# RoB 2 assessments of eight vitamin D trial results (batch A), with verbatim support

One of the eight results is at low risk of bias: hospitalisation for acute respiratory infection in the Mongolian tuberculosis trial (item 1). Two are at high risk: Finnish Vitamin D Trial (FIND) all-cause death (item 2) and the soccer-player countermovement jump (item 6). The other five are at some concerns. Item 5 (Hangelbroek) is some concerns by the default algorithm, but I would override it to high.

## TL;DR
- **Low risk:** only item 1 (Ganmaa 2020, hospitalisation for acute respiratory infection). Its sequence was computer-generated, the list was held off-site, it was double-blind, 99.6% of randomised children were analysed, and the outcome was pre-registered with a protocol and statistical analysis plan (SAP) posted before the trial ended.
- **High risk:** item 2 (FIND) and item 6 (Jastrzębska). FIND's "death from any cause" counts only deaths that were the *first* incident event, so it misses deaths that followed a nonfatal cardiovascular or cancer event. FIND also compared both doses combined against placebo only post hoc. The soccer trial enrolled 40 players, randomised 35 and analysed 24, and excluded players for poor attendance.
- **Some concerns:** items 3, 4, 5, 7 and 8. The usual reasons were no trial-specific pre-specified analysis plan (items 3–5, 7, 8), incomplete outcome data (items 4 and 5) and per-protocol exclusions (item 8). Item 5 reports strength only in a biopsy-selected 22-person subset of a 78-person trial. That is why I would override its domain 3 judgement to high.

## Key Findings

| # | Trial / result | D1 | D2 | D3 | D4 | D5 | Overall |
|---|---|---|---|---|---|---|---|
| 1 | Ganmaa 2020, children hospitalised for acute respiratory infection (29/4401 vs 34/4418) | Low | Low | Low | Low | Low | **Low** |
| 2 | Virtanen 2022 (FIND), death from any cause, both doses combined vs placebo (HR 0.81, 0.32–2.06) | Low | Low | Some concerns | High | Some concerns | **High** |
| 3 | Friedberg 2024 (ILyAD), bone fractures as adverse events (3/137 vs 0/72) | Low | Low | Low | Low | Some concerns | **Some concerns** |
| 4 | Huang 2025, ≥1 fall in 12 months, group A vs B (1/19 vs 2/20) | Low | Low | Some concerns | Low | Some concerns | **Some concerns** |
| 5 | Hangelbroek 2019, Biodex leg-extension peak torque at 6 months | Low | Low | Some concerns* | Low | Some concerns | **Some concerns*** |
| 6 | Jastrzębska 2022, countermovement jump (CMJ) at T3 | Some concerns | High | High | Low | Some concerns | **High** |
| 7 | Woo 2022, systolic blood pressure at 6 months | Low | Low | Low | Some concerns | Some concerns | **Some concerns** |
| 8 | Grześkiewicz 2026, relative mean power in the first Wingate test after 21 days | Low | Some concerns | Low | Low | Some concerns | **Some concerns** |

*Expert override proposed: domain 3 high, so overall high (see item 5).

## Details

**Item 1 (Ganmaa, NEJM 2020).** The appendix describes a computer-generated sequence in blocks of ten, stratified by school.\[1\] Copies of the list were held only by the data and safety monitoring board (DSMB) and two named people, and labelled bottles were linked to pre-assigned ID numbers.\[1\] The capsules were identical, and participants, clinicians and outcome assessors were masked.\[1\]\[2\] The paper excluded 32 children with less than one day of follow-up, so 8819 of 8851 (99.6%) were analysed.\[1\] An inverse-probability-weighted sensitivity analysis gave the same risk ratio (0.86, 0.52–1.40).\[1\]\[2\] "Incidence of acute respiratory infection requiring hospitalization" was a registered secondary outcome, and the protocol and SAP were posted on ClinicalTrials.gov on 25 April 2019, before the intervention ended in May 2019.\[3\]\[4\]\[5\] The paper reports participants with ≥1 hospitalisation rather than incidence; I treat this as a different metric of the same registered outcome, not a selective choice.\[2\]

**Item 2 (FIND, AJCN 2022).** Randomisation (by an external statistician using computer-generated numbers), allocation concealment and blinding are sound.\[6\] Two problems drive the judgement:
- **The mortality measure (domain 4).** Table 2's "death from any cause" row counts only the 19 deaths that were a participant's first incident event.\[6\]\[7\] The paper notes that 35 cancer deaths were "not first incident events".\[6\] The row is therefore not a full all-cause mortality count, and I answered 4.1 probably yes, giving high risk.
- **Post hoc analysis and censoring (domain 5, domain 3).** The combined-dose comparison was explicitly post hoc.\[6\] Follow-up was censored at withdrawal for 412 participants (16.5%), even though the paper also states there were no registry losses to follow-up.\[6\]
The default is high. An assessor who judges the truncation to be non-differential under blinding could argue for some concerns. Either way, reviewers should ask the authors for the total death count rather than use the 7/7/5 figures.

**Item 3 (ILyAD, eClinicalMedicine 2024).** Randomisation used random blocks of 3 or 6 in a central REDCap module, and everyone except one statistician was blinded.\[8\]\[9\] Adverse events were recorded at visits every three months for 209 of 211 randomised patients.\[8\]\[9\] Fractures were not a pre-specified outcome. The protocol's safety assessments name only calcium monitoring, so domain 5 is some concerns.\[9\] The counts (3 vs 0, two of them traumatic) are too sparse for an effect estimate.\[8\]

**Item 4 (Huang, Aging Clin Exp Res 2025).** The registry says the unblinded team allocated "randomly generated treatment using sealed opaque envelopes".\[10\] Only groups A and B were randomised; group C was assigned by vitamin D status and must be excluded.\[10\]\[11\]\[12\] Falls were analysed post hoc and are not a registered outcome.\[10\]\[11\] The paper gives no A-vs-B effect estimate, only counts and a three-group Fisher P value.\[11\] Three participants were lost to follow-up (2 vs 1), set against only 3 randomised fallers, and one placebo faller was among those lost.\[11\]\[12\]

**Item 5 (Hangelbroek, BMC Geriatr 2019).** The parent D-Fit trial (Vaes, J Nutr 2018; NCT02349282) used a computer-generated SAS list, run by an independent investigator in permuted blocks of 3 stratified by sex and BMI, and was double-blind.\[13\]\[14\]\[15\] This paper, however, reports strength only for 22 of the 52 people randomised to calcifediol or placebo.\[16\] They were chosen "based on how much muscle was available" from biopsies, which may be correlated with muscle mass.\[16\]\[17\]\[18\] Baseline torque already differed (129.7 vs 145.9 Nm), and no between-group estimate is reported.\[16\] The default algorithm gives some concerns. I would override domain 3 to high and recommend the full-trial knee-extension result from Vaes 2018 instead (change +5.9 vs +1.8 Nm, P-interaction 0.74).\[13\]

**Item 6 (Jastrzębska, Nutrients 2022).** The paper says only that players "were randomly assigned"; it describes neither sequence generation nor concealment. Forty players were enrolled and five left through injury or illness before allocation. Of the 35 randomised players, 24 were analysed (11/18 vs 13/17). Players with less than 85% training attendance were excluded, which is a per-protocol exclusion. Supplementation ended in mid-March, but the COVID-19 lockdown moved T3 from mid-March to May 2020, so testing did not happen immediately after supplementation (paper §2.4–2.5). The paper calls its own design "cross-sectional", and I found no registration.

**Item 7 (Woo, Medicine 2022).** Randomisation was web-based and computerised at each site, and all 73 patients completed.\[19\] Blinding of staff is not described, and neither is the blood-pressure measurement method. Systolic blood pressure is not among the listed pre-specified endpoints, and I found no registration. Between-group P = 0.30, while the abstract stresses the within-group fall. The paper also contradicts itself, mentioning "patients who … dropped out".\[19\]

**Item 8 (Grześkiewicz, Front Physiol 2026).** Bottles were coded with random numbers, matched for appearance and taste, and double-blind. Three of 30 participants were excluded for non-compliance (1 vs 2), so the analysis is per-protocol.\[20\] The cited registration is NCT03417700, "Vitamin D as a Factor Modifying Adaptation to Exercise". It is an umbrella record describing an 800 IU/4000 IU study that started on 5 January 2018 and was completed on 10 January 2020. At least four other Gdańsk papers with different designs cite it, including the 2021 and 2024 Nutrients ultramarathon studies and a 2019 Front Pharmacol lumbar-fusion study. It is therefore not a trial-specific pre-specified plan.

## Caveats
- ClinicalTrials.gov blocked direct access (robots/reCAPTCHA).\[21\] Registry content comes from the classic.clinicaltrials.gov mirror, retrieved by a sub-agent, and from search snippets, as marked in the JSON.
- For items 1–3 and 5, protocols or registrations exist but I did not read every SAP section. Domain 5 answers rest on the documents named.
- No published risk-of-bias assessment was consulted. A football meta-analysis that rated item 6 appeared in search results; it was deliberately ignored.

```json
[
 {"item":1,"doi":"10.1056/nejmoa1915176","outcome":"respiratory_infection","result_assessed":"Children with ≥1 hospitalization for acute respiratory infection over 3 years: 29/4401 vs 34/4418, adjusted RR 0.86 (0.52–1.40)","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC7476371/ (paper)","https://pmc.ncbi.nlm.nih.gov/articles/instance/7476371/bin/NIHMS1614789-supplement-Supplement1.pdf (supplement)","https://clinicaltrials.gov/ProvidedDocs/55/NCT02276755/Prot_SAP_000.pdf (protocol/SAP)","https://classic.clinicaltrials.gov/ct2/show/NCT02276755 (registry)"],
  "answers":{
   "1.1":{"answer":"Y","quote":"These 5-digit numbers were then randomly assigned to one or other of the 2-letter randomization codes allocated to that school in blocks of ten, using a computer-generated random sequence","source":"supplement, Randomization and Masking","reasoning":null},
   "1.2":{"answer":"Y","quote":"Copies of the school randomization list were held by members of the DSMB, Dr Khudyakov and Mr Zinchuk. Neither participants nor trial staff had access to it","source":"supplement, Randomization and Masking","reasoning":null},
   "1.3":{"answer":"N","quote":"The characteristics of the children were balanced between the two groups","source":"paper, Results: Participants","reasoning":null},
   "2.1":{"answer":"N","quote":"Group assignments were concealed from participants, clinicians, and all trial staff (including senior investigators and persons who assessed outcomes).","source":"paper, Methods: Randomization","reasoning":null},
   "2.2":{"answer":"N","quote":"Active and placebo capsules had identical appearance and taste.","source":"supplement, Intervention","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"PY","quote":"For outcomes relating to incidence of tuberculosis disease and ARI, 32 participants had less than one day of follow-up and were excluded from the primary intention-to-treat analysis.","source":"supplement, Statistical Methods","reasoning":"Analysed by assigned group; the 32 exclusions had no follow-up and are handled as missing data."},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is PY"},
   "3.1":{"answer":"Y","quote":"a total of 8819 children had at least one follow-up visit and had data included in the analyses of the incidence of active tuberculosis and the incidence of acute respiratory infection.","source":"paper, Results: Participants","reasoning":"8819/8851 = 99.6%."},
   "3.2":{"answer":"NA","quote":null,"source":null,"reasoning":"3.1 is Y"},
   "3.3":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "3.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "4.1":{"answer":"N","quote":"trial participants had weekly face-to-face visits at which vitamin D3 or placebo was administered and adverse events, including incident active tuberculosis and acute respiratory infection, were recorded.","source":"paper, Methods: Follow-up Assessments","reasoning":null},
   "4.2":{"answer":"N","quote":"During school holidays, details of adverse events were captured every two weeks via telephone.","source":"supplement, Follow-up Assessments","reasoning":"Identical schedule in both arms."},
   "4.3":{"answer":"N","quote":"Group assignments were concealed from participants, clinicians, and all trial staff (including senior investigators and persons who assessed outcomes).","source":"paper, Methods: Randomization","reasoning":null},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"4.3 is N"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"PY","quote":"Incidence of acute respiratory infection requiring hospitalization","source":"registry NCT02276755, Secondary Outcome Measures (https://classic.clinicaltrials.gov/ct2/show/NCT02276755)","reasoning":"Registered secondary outcome; protocol and SAP posted 2019-04-25, before the intervention ended (May 2019) and before unblinding."},\[5\]
   "5.2":{"answer":"PN","quote":"incidence of acute respiratory infection requiring hospitalization","source":"protocol, Secondary Aims","reasoning":"One pre-specified hospitalisation outcome; ≥1-hospitalisation proportion is the natural metric."},\[4\]
   "5.3":{"answer":"PN","quote":"Treatment effects for dichotomous outcomes were estimated with the use of the Mantel–Haenszel risk ratio, with stratification according to school","source":"paper, Methods: Statistical Analysis","reasoning":"Planned analysis; IPW sensitivity analysis identical (0.86, 0.52–1.40)."}
  },
  "domains":{"1":"low","2":"low","3":"low","4":"low","5":"low"},"overall":"low","override_note":null},

 {"item":2,"doi":"10.1093/ajcn/nqab419","outcome":"mortality_all_cause","result_assessed":"Death from any cause (as first incident event), both vitamin D arms combined vs placebo, ~5 years: 12/1665 vs 7/830, HR 0.81 (0.32–2.06)","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC9071497/ (paper)","https://clinicaltrials.gov/study/NCT01463813 (registry; full record not retrievable, snippets only)"],
  "answers":{
   "1.1":{"answer":"Y","quote":"Gender-stratified simple randomization in a 1:1:1 ratio was carried out by a statistician who was not a member of the FIND study group, based on computerized random number generation.","source":"paper, Methods: Trial design","reasoning":null},
   "1.2":{"answer":"PY","quote":"The supplements were in identical containers, with group codes not revealing the intervention printed on the label.","source":"paper, Methods: Trial design","reasoning":"Independent statistician and coded, identical containers sent by post imply concealment."},
   "1.3":{"answer":"N","quote":"There were no major differences between the 3 arms at baseline.","source":"paper, Results","reasoning":null},
   "2.1":{"answer":"N","quote":"A double-blind setting was maintained throughout the study.","source":"paper, Methods: Trial design","reasoning":null},
   "2.2":{"answer":"N","quote":"The pills were otherwise identical, but contained either 0, 1600 IU, or 3200 IU of vitamin D3 per pill.","source":"paper, Methods: Trial design","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"Y","quote":"A Cox proportional-hazards model was used to predict hazards of endpoints in the 3 arms.","source":"paper, Statistical Analysis","reasoning":"Table 2 uses all randomised (830/832/833) by assigned arm."},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is Y"},
   "3.1":{"answer":"PN","quote":"Participants contributed follow-up time from randomization until the endpoint, death, end of the 5-year follow-up, or withdrawing from the study due to personal reasons (n = 412).","source":"paper, Statistical Analysis","reasoning":"16.5% censored at withdrawal although registry linkage could have supplied deaths."},
   "3.2":{"answer":"N","quote":"There were no losses to follow-up.","source":"paper, Endpoint assessment","reasoning":"Registry data existed but the analysis censored withdrawals; no sensitivity analysis."},
   "3.3":{"answer":"PY","quote":"withdrawing from the study due to personal reasons (n = 412)","source":"paper, Statistical Analysis","reasoning":"Older adults may withdraw because of declining health, which is related to death."},
   "3.4":{"answer":"PN","quote":"A double-blind setting was maintained throughout the study.","source":"paper, Methods","reasoning":"Under blinding, arm-dependent health-related withdrawal is unlikely."},
   "4.1":{"answer":"PY","quote":"During the follow-up, 11, 14, and 10 participants died due to cancer in the placebo, 1600 IU/day, and 3200 IU/day vitamin D3 arms, respectively, but these were not first incident events","source":"paper, Results: Cancer","reasoning":"The 'death from any cause' row counts only the 19 deaths that were first events, so the measure misses deaths after a nonfatal endpoint."},
   "4.2":{"answer":"N","quote":"The National Death Registry, in collaboration with Statistics Finland (license TK-53–507–20), was used for the mortality data.","source":"paper, Endpoint assessment","reasoning":null},
   "4.3":{"answer":"NA","quote":null,"source":null,"reasoning":"4.1 is PY"},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"N","quote":"Because of the low number of events, in the post hoc analyses we also analyzed the effects after combining the 2 vitamin D arms.","source":"paper, Statistical Analysis","reasoning":"The assessed combined-arm comparison was post hoc; no SAP available."},
   "5.2":{"answer":"PN","quote":"In total, 19 participants had death as the first incident event, without statistically significant differences in the event rates between the 3 arms","source":"paper, Results: All-cause mortality","reasoning":"One mortality measure reported; the first-event definition follows the composite-endpoint design, not the results."},
   "5.3":{"answer":"PN","quote":"The models were adjusted for age and sex.","source":"paper, Statistical Analysis","reasoning":"Per-dose and combined HRs are both shown in Table 2."}
  },
  "domains":{"1":"low","2":"low","3":"some concerns","4":"high","5":"some concerns"},"overall":"high",
  "override_note":"No override. Domain 4 is high because the reported 'death from any cause' is death as first incident event only (19 deaths), excluding at least 35 cancer deaths that followed an earlier event. An assessor who judges this truncation non-differential under blinding could rate domain 4 some concerns (overall some concerns). Ask the authors for total deaths."},

 {"item":3,"doi":"10.1016/j.eclinm.2024.102959","outcome":"fracture_any","result_assessed":"Participants with bone fracture adverse events during study treatment: 3/137 vitamin D vs 0/72 placebo","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC11638608/ (paper)","https://cdn.clinicaltrials.gov/large-docs/55/NCT03078855/Prot_SAP_000.pdf (protocol)","https://clinicaltrials.gov/study/NCT03078855 (registry)"],
  "answers":{
   "1.1":{"answer":"Y","quote":"Within each stratum, participants were 2:1 block-randomized with random block sizes of three or six to maintain treatment:control balance and preserve blinding.","source":"paper, Randomization and masking","reasoning":null},
   "1.2":{"answer":"Y","quote":"Randomization and subsequent drug dispensing were performed at each site within the customized REDCap Randomization Module.","source":"paper, Randomization and masking","reasoning":"Central web allocation of blinded bottle numbers."},\[9\]
   "1.3":{"answer":"N","quote":"Demographics of study participants were balanced between the arms and are detailed in Table 1.","source":"paper, Results","reasoning":null},
   "2.1":{"answer":"N","quote":"Patients were randomized in a double-blind, 2:1 fashion to receive 2000 IU vitamin D3 (cholecalciferol) or placebo daily (BioTech Pharmacal Inc.) beginning on day one of rituximab.","source":"paper, Procedures","reasoning":null},
   "2.2":{"answer":"N","quote":"All study personnel were blinded to the treatment assignment except one statistician.","source":"paper, Randomization and masking","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"PY","quote":"Two patients were later determined to be ineligible and three withdrew prior to receiving vitamin D/placebo, leaving 206 patients for the primary analysis cohort","source":"paper, Results","reasoning":"Safety tables include 209/211 randomised, analysed by assigned arm."},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is PY"},
   "3.1":{"answer":"PY","quote":"Adverse events were assessed beginning on Day 1 through 30 days after the last dose of vitamin D/placebo.","source":"paper, Outcomes","reasoning":"AE data for 209/211 (99%)."},
   "3.2":{"answer":"NA","quote":null,"source":null,"reasoning":"3.1 is PY"},
   "3.3":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "3.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "4.1":{"answer":"PN","quote":"Study visits were conducted every three months and included physical exam, adverse event assessment, drug distribution and drug reconciliation.","source":"paper, Procedures","reasoning":"Passive AE capture is acceptable for clinically apparent fractures."},
   "4.2":{"answer":"N","quote":"Study visits were conducted every three months and included physical exam, adverse event assessment, drug distribution and drug reconciliation.","source":"paper, Procedures","reasoning":"Same schedule in both arms."},
   "4.3":{"answer":"N","quote":"All study personnel were blinded to the treatment assignment except one statistician.","source":"paper, Randomization and masking","reasoning":null},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"4.3 is N"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"PN","quote":"Blood calcium levels will be measured at baseline, week 13 and annual visits to monitor for hypercalcemia.","source":"protocol (final 01JUL2020), Safety Assessments","reasoning":"Fractures are not a pre-specified outcome or analysis in the protocol or registry."},\[9\]
   "5.2":{"answer":"PN","quote":"Adverse events of interest potentially associated with vitamin D supplementation were rare and detailed in Table 3.","source":"paper, Results","reasoning":"All AEs of interest reported by grade."},
   "5.3":{"answer":"PN","quote":"Three participants assigned to vitamin D experienced bone fractures; two in the setting of trauma.","source":"paper, Results","reasoning":"Simple counts only."}
  },
  "domains":{"1":"low","2":"low","3":"low","4":"low","5":"some concerns"},"overall":"some concerns","override_note":null},

 {"item":4,"doi":"10.1007/s40520-025-02938-4","outcome":"falls","result_assessed":"Participants with ≥1 fall during 12 months, randomised group A (vitamin D) vs group B (placebo): 1/19 vs 2/20","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC11846746/ (paper)","https://earbalancesg.com/wp-content/uploads/2025/12/Otolaryngol-head-neck-surg-2024-Chua-Randomized-Controlled-Trial-Assessing-Vitamin-D-s-Role-in-Reducing-BPPV.pdf (main trial report, Chua 2025)","https://classic.clinicaltrials.gov/ct2/show/NCT04578470 (registry)"],
  "answers":{
   "1.1":{"answer":"PY","quote":"Randomisation will be undertaken by the unblinded team, who will allocate randomly generated treatment using sealed opaque envelopes.","source":"registry NCT04578470, description","reasoning":"Random generation stated; method not detailed."},
   "1.2":{"answer":"PY","quote":"Randomisation will be undertaken by the unblinded team, who will allocate randomly generated treatment using sealed opaque envelopes.","source":"registry NCT04578470, description","reasoning":"Sealed opaque envelopes; sequential numbering not stated."},
   "1.3":{"answer":"PN","quote":"Female gender, n (%) | 35 (66.0) | 15 (79.0) | 12 (60) | 8 (57.1)","source":"paper, Table 1","reasoning":"Imbalances (sex, fear of falling, prior falls 0 vs 2) are compatible with chance at n=39."},
   "2.1":{"answer":"N","quote":"Clinical teams and patients were blinded to the treatments received.","source":"paper, Objectives and trial design","reasoning":null},
   "2.2":{"answer":"PY","quote":"the randomisation process and administration of Vitamin D treatment or placebo was administered by the unblinded team leaving all others blinded to the study.","source":"Chua 2025, Recruitment Process","reasoning":"The dispensing team knew allocation."},
   "2.3":{"answer":"PN","quote":"Compliance to medications was checked during the 6-month physical review where randomised patients were requested to bring in their prescribed medications for a final compliance pill count.","source":"paper, Patient assessments and follow up","reasoning":"No trial-context deviations reported; dispensers had no further role."},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"2.3 is PN"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"PY","quote":"Participants were analysed based on original group assignment with intention to treat protocol","source":"paper, Results","reasoning":null},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is PY"},
   "3.1":{"answer":"PN","quote":"10.5% (2/19) of participants in group A were lost to follow-up before 6 months post randomization, while 5% (1/20) in group B were lost to follow-up before 12 months post randomization.","source":"paper, Results","reasoning":"36/39 complete, but only 3 randomised fallers."},
   "3.2":{"answer":"N","quote":"For the 2 participants in Group B who fell, one of them had a vitamin D level of only 12.3 at the start of study and no end point vitamin D levels as the patient was lost to follow up.","source":"paper, Results","reasoning":"No sensitivity analysis; missing participants apparently counted as non-fallers."},
   "3.3":{"answer":"PY","quote":"10.5% (2/19) of participants in group A were lost to follow-up before 6 months post randomization","source":"paper, Results","reasoning":"Loss to follow-up in older adults can follow falls or injury."},
   "3.4":{"answer":"PN","quote":"Clinical teams and patients were blinded to the treatments received.","source":"paper","reasoning":"Small, similar losses (2 vs 1) under blinding."},
   "4.1":{"answer":"PN","quote":"At physical reviews at the 6- and 12-month mark, patients were interviewed on symptoms relating to falls and fear of falling and BPPV recurrence","source":"paper, Patient assessments and follow up","reasoning":"Six-monthly recall is suboptimal but acceptable."},
   "4.2":{"answer":"N","quote":"Follow ups for all 3 groups included a physical clinic review at 1–2 weeks, 3 month tele-consult, 6 month physical review by audiologist and dietitian, 9 month tele-consult and 12 month physical review by audiologist and dietitian.","source":"paper, Patient assessments and follow up","reasoning":null},
   "4.3":{"answer":"N","quote":"All clinical investigators were blinded to the group assignments.","source":"paper, Objectives and trial design","reasoning":"Self-reported falls by blinded participants."},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"4.3 is N"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"N","quote":"This was a post-hoc analysis of data that were prospectively collected in a phase IIa single centre, placebo controlled, double blind randomized controlled trial","source":"paper, Objectives and trial design","reasoning":"Falls are not a registered outcome (registry lists only BPPV recurrence and time to recurrence)."},
   "5.2":{"answer":"PN","quote":"Participants with incident fall during 12-month follow-up (n = 4)","source":"paper, Table 2","reasoning":"Only fallers reported; too few events to suggest selection among fall measures."},
   "5.3":{"answer":"PN","quote":"P values were based on Fisher’s exact test for categorical factors","source":"paper, Table 2 footnote","reasoning":"Counts reported; no competing analyses."}
  },
  "domains":{"1":"low","2":"low","3":"some concerns","4":"low","5":"some concerns"},"overall":"some concerns",
  "override_note":"The paper reports no A-vs-B effect estimate, only counts by original group (A 1/19, B 2/20) and a three-group Fisher P value that includes non-randomised group C. Use the A and B counts only."},

 {"item":5,"doi":"10.1186/s12877-019-1156-5","outcome":"muscle_strength","result_assessed":"Biodex leg-extension peak torque after 6 months, calcifediol 10 µg/d (n=10) vs placebo (n=12): 157.2±56.1 vs 133.6±64.1 Nm","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC6540468/ (paper)","https://www.sciencedirect.com/science/article/pii/S0022316622163091 (parent trial, Vaes 2018 J Nutr)","https://classic.clinicaltrials.gov/ct2/show/NCT02349282 (registry)"],
  "answers":{
   "1.1":{"answer":"Y","quote":"An independent investigator randomly allocated participants to 1 of the 3 intervention groups by a computer-generated list (SAS software 9.20 SAS Institute).","source":"parent trial Vaes 2018, Methods: Intervention","reasoning":null},
   "1.2":{"answer":"PY","quote":"Both the participants and investigators were blinded to treatment allocation and study supplements were identical in appearance and taste.","source":"parent trial Vaes 2018, Methods: Intervention","reasoning":"Independent allocator and identical supplements; concealment implied, not stated."},
   "1.3":{"answer":"PN","quote":"BioDex Leg Extension Peak Torque (Nm) | 129.7 ± 48.9 | 133.6 ± 64.1 | 145.9 ± 50.3 | 157.2 ± 56.1","source":"paper, Table 1","reasoning":"Subset baseline difference compatible with chance at n=22; arises from post-randomisation selection (domain 3)."},
   "2.1":{"answer":"N","quote":"Both the participants and investigators were blinded to treatment allocation and study supplements were identical in appearance and taste.","source":"parent trial Vaes 2018, Methods","reasoning":null},
   "2.2":{"answer":"N","quote":"Both the participants and investigators were blinded to treatment allocation and study supplements were identical in appearance and taste.","source":"parent trial Vaes 2018, Methods","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"PY","quote":"Changes in muscle strength and vitamin D levels were evaluated using linear mixed models using the lme4 library","source":"paper, Data analysis","reasoning":"Analysed by randomised group; subset exclusion handled in domain 3."},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is PY"},
   "3.1":{"answer":"N","quote":"A subset of samples was taken from the main study based on how much muscle was available for transcriptomics analysis (12 subjects in the placebo arm and 10 subjects in the calcifediol arm).","source":"paper, Study Design & Population","reasoning":"22 of 52 randomised to these two arms (26 each in the parent trial)."},
   "3.2":{"answer":"N","quote":"However, there are no indications that our study was underpowered, or that a specific bias was introduced between the placebo and calcifediol groups.","source":"paper, Discussion","reasoning":"Assertion only; no analysis."},
   "3.3":{"answer":"PY","quote":"based on how much muscle was available for transcriptomics analysis","source":"paper, Study Design & Population","reasoning":"Biopsy yield may correlate with muscle size and strength."},
   "3.4":{"answer":"PN","quote":"A subset of samples was taken from the main study based on how much muscle was available for transcriptomics analysis","source":"paper","reasoning":"Selection was technical and made under blinding, not directly on strength change."},
   "4.1":{"answer":"N","quote":"Isometric leg muscle strength (leg extension and leg flexion) was assessed using a Biodex System 4 dynamometer (Biodex Medical Systems, Shirley, NY, USA).","source":"paper, Strength measurements","reasoning":null},
   "4.2":{"answer":"N","quote":"Researchers provided standardized verbal encouragement during the strength tests.","source":"paper, Strength measurements","reasoning":null},
   "4.3":{"answer":"N","quote":"Both the participants and investigators were blinded to treatment allocation and study supplements were identical in appearance and taste.","source":"parent trial Vaes 2018, Methods","reasoning":null},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"4.3 is N"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"PN","quote":"No power analysis was performed to determine the number of subjects needed for the transcriptomics analysis.","source":"paper, Study Design & Population","reasoning":"Knee extension is the registered primary outcome, but this subset analysis was not pre-specified; registration was first posted after the trial started."},
   "5.2":{"answer":"PN","quote":"Change in muscle strength, knee extension strength (measured by Biodex System)","source":"registry NCT02349282, Primary Outcome","reasoning":"Registered measure at end of study."},
   "5.3":{"answer":"PN","quote":"No differences were observed in muscle strength outcomes (BioDex leg extension and flexion peak torque, Table 1).","source":"paper, Results","reasoning":"Only pre/post means±SD reported, no selectable estimates."}
  },
  "domains":{"1":"low","2":"low","3":"some concerns","4":"low","5":"some concerns"},"overall":"some concerns",
  "override_note":"Expert override: domain 3 high (overall high). Strength is reported for a non-random 42% subset selected by biopsy yield, with a visible baseline imbalance and no between-group estimate. Prefer the full-trial result in Vaes 2018 (calcifediol +5.9 vs placebo +1.8 Nm, P-interaction 0.74)."},

 {"item":6,"doi":"10.3390/nu14030521","outcome":"muscle_power","result_assessed":"Countermovement jump at T3 (May 2020, first post-supplementation test): GS 44.2±3.66 vs GP 44.9±4.26 cm","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC8838295/ (paper)"],
  "answers":{
   "1.1":{"answer":"NI","quote":"The players were randomly assigned to the groups and were not significantly different in 25(OH)D concentration between GS and GP at baseline.","source":"paper, 2.1 Participants","reasoning":"Only states random assignment; no method. No protocol or registry found."},
   "1.2":{"answer":"NI","quote":null,"source":null,"reasoning":"No description of concealment in the paper; no registry or protocol found."},
   "1.3":{"answer":"PN","quote":"The players were randomly assigned to the groups and were not significantly different in 25(OH)D concentration between GS and GP at baseline.","source":"paper, 2.1 Participants","reasoning":"T2 CMJ 43.7 vs 44.7 cm; no marked imbalance."},
   "2.1":{"answer":"N","quote":"Players and the person who administered the supplementation were blinded as to the group’s assignment.","source":"paper, 2.6.4 Supplementation of Vitamin D","reasoning":null},
   "2.2":{"answer":"N","quote":"Players and the person who administered the supplementation were blinded as to the group’s assignment.","source":"paper, 2.6.4","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"N","quote":"Players who did not participate in at least 85% of training sessions were excluded from the study.","source":"paper, 2.2 Inclusion and Exclusion Criteria","reasoning":"Completers-only, per-protocol analysis."},
   "2.7":{"answer":"PY","quote":"This project stage was completed by 11 players from GS and 13 players from GP","source":"paper, 2.1 Participants","reasoning":"11 of 35 (31%) excluded, unevenly (7 vs 4)."},
   "3.1":{"answer":"N","quote":"This project stage was completed by 11 players from GS and 13 players from GP","source":"paper, 2.1 Participants","reasoning":"24/35 = 69%."},
   "3.2":{"answer":"N","quote":"Due to the COVID-19 pandemic and other random occurrences, only 24 players completed the project","source":"paper, 2.1 Participants","reasoning":"No sensitivity analysis."},
   "3.3":{"answer":"PY","quote":"Injuries and illnesses prevented five players from continuing the research.","source":"paper, 2.1 Participants","reasoning":"Injury and low attendance relate to physical performance."},
   "3.4":{"answer":"PY","quote":"This project stage was completed by 11 players from GS and 13 players from GP","source":"paper","reasoning":"Differential losses (39% vs 24%) for performance-related reasons."},
   "4.1":{"answer":"N","quote":"The test consisted of two maximal vertical jumps without (squad jump, SJ) and two counter movement jumps (CMJ).","source":"paper, 2.6.7 Explosive Power Measurement","reasoning":null},
   "4.2":{"answer":"N","quote":"All the measurements were performed at the following four times","source":"paper, 2.4","reasoning":"Same tests and times in both groups."},
   "4.3":{"answer":"NI","quote":null,"source":null,"reasoning":"Blinding of jump-test assessors not reported (only players and supplement administrator)."},
   "4.4":{"answer":"PN","quote":"Only the best (the highest) results (in centimeters) were used in the final analysis.","source":"paper, 2.6.7","reasoning":"Quantitative jump height with blinded participants; little room for assessor influence."},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"4.4 is PN"},
   "5.1":{"answer":"PN","quote":"The study employed a cross-sectional study design.","source":"paper, 2.3 Study Design","reasoning":"No registration or protocol cited or found."},
   "5.2":{"answer":"PN","quote":"A significant time effect was identified according to the level of 25(OH)D concentration, blood parameters, running time on a distance of 30 m, and CMJ.","source":"paper, Results","reasoning":"CMJ reported at all time points alongside other jump tests."},
   "5.3":{"answer":"PN","quote":"a two-factorial analysis of variance (ANOVA) was performed for repeated measurements to assess the inter-group and intra-group effects.","source":"paper, 2.7 Statistical Analyses","reasoning":"Single analysis approach."}
  },
  "domains":{"1":"some concerns","2":"high","3":"high","4":"low","5":"some concerns"},"overall":"high",
  "override_note":"Supplementation ended in mid-March, but the COVID-19 lockdown moved T3 from mid-March to mid-May 2020, so testing did not happen immediately after supplementation (paper §2.5). No between-group estimate at T3 is reported (group × time not significant for CMJ)."},

 {"item":7,"doi":"10.1097/md.0000000000029623","outcome":"blood_pressure_systolic","result_assessed":"Systolic BP at 6 months: 110.9±15.8 vitamin D (n=39) vs 112.1±13.8 mmHg placebo (n=34); between-group P=0.30 for change","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC9302363/ (paper)"],
  "answers":{
   "1.1":{"answer":"Y","quote":"Web-based computerized randomization was conducted at each participating site.","source":"paper, 2.1 Study population","reasoning":null},
   "1.2":{"answer":"PY","quote":"Web-based computerized randomization was conducted at each participating site.","source":"paper, 2.1","reasoning":"Web-based central allocation implies concealment."},
   "1.3":{"answer":"PN","quote":"The 2 groups of participants were balanced for baseline clinical, laboratory, and hemodynamic variables","source":"paper, 3.1","reasoning":"Baseline vitamin D (P=0.04) and triglycerides differ; consistent with chance. Baseline SBP 122.2 vs 116.4 (P=0.20)."},
   "2.1":{"answer":"PN","quote":"the placebo group was administered 1 tablet of placebo of vitamin D3, which was formulated for this study.","source":"paper, 2.1","reasoning":"Matching placebo; participant blinding not explicitly stated."},
   "2.2":{"answer":"NI","quote":null,"source":null,"reasoning":"No statement on blinding of investigators or staff."},
   "2.3":{"answer":"PN","quote":"Vitamin D3 supplementation was well tolerated, and therefore, there was no follow-up loss or major side effects in either group.","source":"paper, 3.1","reasoning":"No trial-context deviations reported."},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"2.3 is PN"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"Y","quote":"Seventy-three patients were enrolled in our study and were randomized into treatment (39 patients) or placebo (34 patients) groups. All patients completed the study at the 6-month follow-up.","source":"paper, 3.1","reasoning":null},
   "2.7":{"answer":"NA","quote":null,"source":null,"reasoning":"2.6 is Y"},
   "3.1":{"answer":"PY","quote":"All patients completed the study at the 6-month follow-up.","source":"paper, 3.1","reasoning":"Contradicted by a sentence on patients who 'dropped out'; BP denominators not shown."},
   "3.2":{"answer":"NA","quote":null,"source":null,"reasoning":"3.1 is PY"},
   "3.3":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "3.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "4.1":{"answer":"PN","quote":"S BP (mm Hg) | 122.2 ± 15.6 | 110.9 ± 15.8","source":"paper, Table 3","reasoning":"Office BP is standard, but the method is not described."},
   "4.2":{"answer":"PN","quote":"Subsequent visits took place 6 months later, and blood tests were repeated at each visit.","source":"paper, 2.1","reasoning":"Same visit schedule both arms."},
   "4.3":{"answer":"NI","quote":null,"source":null,"reasoning":"Assessor blinding reported only for PAT and echocardiography, not BP."},
   "4.4":{"answer":"PY","quote":null,"source":null,"reasoning":"Manual office BP is susceptible to observer influence (digit preference)."},
   "4.5":{"answer":"PN","quote":"the placebo group was administered 1 tablet of placebo of vitamin D3, which was formulated for this study.","source":"paper, 2.1","reasoning":"Placebo-controlled; no evidence assessors knew allocation."},
   "5.1":{"answer":"PN","quote":"Key prespecified secondary endpoints included the difference in change in the 6 MWT distance (baseline to 6 months) between the 2 groups, symptoms (as assessed by the EQ5D questionnaire and NYHA classification), cardiac structure and function (as assessed by echocardiography), safety endpoints of serum calcium concentration, and vitamin D levels.","source":"paper, 2.2 Outcome variables","reasoning":"BP is not among pre-specified endpoints; no registration found."},
   "5.2":{"answer":"PN","quote":"S BP (mm Hg) | 122.2 ± 15.6 | 110.9 ± 15.8","source":"paper, Table 3","reasoning":"Single BP measure, two time points."},
   "5.3":{"answer":"PN","quote":"P value shows the comparison of changes between the Vitamin D and placebo groups during the 6 month follow-up period.","source":"paper, Table 3 footnote","reasoning":"Between-group result reported (P=0.30), although the abstract emphasises within-group change."}
  },
  "domains":{"1":"low","2":"low","3":"low","4":"some concerns","5":"some concerns"},"overall":"some concerns","override_note":null},

 {"item":8,"doi":"10.3389/fphys.2026.1867500","outcome":"muscle_power","result_assessed":"Relative mean power in the first Wingate test after 21 days: 7.77±0.35 vitamin D (n=14) vs 7.58±0.79 W/kg placebo (n=13)","full_text_read":true,
  "sources":["https://pmc.ncbi.nlm.nih.gov/articles/PMC13585618/ (paper)","https://clinicaltrials.gov/study/NCT03417700 (registry, search snippet)"],
  "answers":{
   "1.1":{"answer":"PY","quote":"To preserve blinding, both preparations were provided in sealed sintered-glass bottles labeled with randomly assigned numbers, and neither the participants nor the investigators were aware of group allocation.","source":"paper, Vitamin D supplementation","reasoning":"Random numbering implies a random list; generation method not described."},
   "1.2":{"answer":"PY","quote":"To preserve blinding, both preparations were provided in sealed sintered-glass bottles labeled with randomly assigned numbers, and neither the participants nor the investigators were aware of group allocation.","source":"paper, Vitamin D supplementation","reasoning":"Pre-coded identical bottles conceal allocation."},
   "1.3":{"answer":"PN","quote":"Before the intervention, 25(OH)D concentrations did not differ between the placebo and vitamin D3 groups (p = 0.724).","source":"paper, Results","reasoning":"Baseline IL-6 differed (p=0.047), consistent with chance; baseline power similar."},
   "2.1":{"answer":"N","quote":"The placebo group received an equivalent volume of vegetable oil matched for appearance, taste, and consistency.","source":"paper, Vitamin D supplementation","reasoning":null},
   "2.2":{"answer":"N","quote":"neither the participants nor the investigators were aware of group allocation.","source":"paper, Vitamin D supplementation","reasoning":null},
   "2.3":{"answer":"NA","quote":null,"source":null,"reasoning":"2.1 and 2.2 are N"},
   "2.4":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "2.6":{"answer":"N","quote":"During the intervention, one participant from the vitamin D3 group and two from the placebo group were excluded because of non-compliance, leaving 27 participants for the final analyses","source":"paper, Participants","reasoning":"Exclusion for non-compliance is a per-protocol analysis."},
   "2.7":{"answer":"PN","quote":"leaving 27 participants for the final analyses (vitamin D3, n = 14; placebo, n = 13","source":"paper, Participants","reasoning":"3/30 excluded (1 vs 2); limited impact."},
   "3.1":{"answer":"PN","quote":"leaving 27 participants for the final analyses (vitamin D3, n = 14; placebo, n = 13","source":"paper, Participants","reasoning":"90% analysed in a 30-person trial."},
   "3.2":{"answer":"N","quote":null,"source":null,"reasoning":"No sensitivity analysis reported."},
   "3.3":{"answer":"PN","quote":"one participant from the vitamin D3 group and two from the placebo group were excluded because of non-compliance","source":"paper, Participants","reasoning":"Supplement non-compliance is unlikely to depend on anaerobic power."},
   "3.4":{"answer":"NA","quote":null,"source":null,"reasoning":"3.3 is PN"},
   "4.1":{"answer":"N","quote":"Maximal anaerobic performance was assessed using two consecutive Wingate Anaerobic Tests (2xWAnT) performed on a Monark 894E cycle ergometer (Peak Bike, Sweden)","source":"paper, Maximal anaerobic effort","reasoning":null},
   "4.2":{"answer":"N","quote":"The same protocol was repeated after the 21-day intervention.","source":"paper, Experimental overview","reasoning":null},
   "4.3":{"answer":"N","quote":"neither the participants nor the investigators were aware of group allocation.","source":"paper, Vitamin D supplementation","reasoning":null},
   "4.4":{"answer":"NA","quote":null,"source":null,"reasoning":"4.3 is N"},
   "4.5":{"answer":"NA","quote":null,"source":null,"reasoning":"not asked"},
   "5.1":{"answer":"PN","quote":"In addtition to training, supplementation of vitamin D (800IU and 4000IU) will be administered.","source":"registry NCT03417700 (search snippet, https://clinicaltrials.gov/study/NCT03417700)","reasoning":"The cited registration ('Vitamin D as a Factor Modifying Adaptation to Exercise'; started 2018-01-05, completed 2020-01-10) describes a different 800/4000 IU study and is also cited by at least four other Gdańsk papers with different designs (e.g., Nutrients 2021 ultramarathon study). No trial-specific plan."},
   "5.2":{"answer":"PN","quote":"The following normalized performance variables were recorded during both tests: relative peak power (W/kg) and relative mean power (W/kg).","source":"paper, Maximal anaerobic effort","reasoning":"All four Wingate measures reported."},
   "5.3":{"answer":"PN","quote":"Differences in body composition and Wingate Anaerobic Test (WAnT) performance variables were evaluated using two-way mixed-design ANOVA","source":"paper, Statistical analysis","reasoning":"Single analysis approach."}
  },
  "domains":{"1":"low","2":"some concerns","3":"low","4":"low","5":"some concerns"},"overall":"some concerns","override_note":null}
]
```

## Sources

1. <https://pmc.ncbi.nlm.nih.gov/articles/instance/7476371/bin/NIHMS1614789-supplement-Supplement1.pdf>
2. [Vitamin D Supplements for Prevention of Tuberculosis Infection and Disease - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7476371)
3. [Vitamin D supplements for fracture prevention in schoolchildren in Mongolia: analysis of secondary outcomes from a multicentre, double-blind, randomised, placebo-controlled trial - The Lancet Diabetes & Endocrinology](<https://www.thelancet.com/journals/landia/article/PIIS2213-8587(23)00317-0/fulltext?_mdAttr=%7B%22target%22%3A%22_blank%22%7D>)
4. [HLMA Research Protocol For use by HMS, HSDM and HSPH Investigators 1](https://clinicaltrials.gov/ProvidedDocs/55/NCT02276755/Prot_SAP_000.pdf)
5. [Study Details](https://classic.clinicaltrials.gov/ct2/show/NCT02276755?amp=&rcv_d=14&show_rss=Y)
6. [Vitamin D supplementation and prevention of cardiovascular disease and cancer in the Finnish Vitamin D Trial: a randomized controlled trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9071497)
7. [See corresponding editorial on page 1255.](https://pdfs.semanticscholar.org/e6a5/53987e64cfd61ef7cca1673387f976ea49d3.pdf)
8. [Vitamin D in patients with low tumor-burden indolent non-Hodgkin lymphoma treated with rituximab therapy (ILyAD): a randomized, phase 3 clinical trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11638608)
9. <https://cdn.clinicaltrials.gov/large-docs/55/NCT03078855/Prot_SAP_000.pdf>
10. <https://classic.clinicaltrials.gov/ct2/show/NCT04578470>
11. [Falls and physical function in older patients with Benign Paroxysmal Positional Vertigo (BPPV): findings from a placebo controlled, double blinded randomized control trial (RCT) investigating efficacy of vitamin D treatment in lowering the recurrence rate of BPPV - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11846746)
12. <https://earbalancesg.com/wp-content/uploads/2025/12/Otolaryngol-head-neck-surg-2024-Chua-Randomized-Controlled-Trial-Assessing-Vitamin-D-s-Role-in-Reducing-BPPV.pdf>
13. [Cholecalciferol or 25-Hydroxycholecalciferol Supplementation Does Not Affect Muscle Strength and Physical Performance in Prefrail and Frail Older Adults](https://www.sciencedirect.com/science/article/pii/S0022316622163091)
14. [Cholecalciferol or 25-Hydroxycholecalciferol Supplementation Does Not Affect Muscle Strength and Physical Performance in Prefrail and Frail Older Adults - PubMed](https://pubmed.ncbi.nlm.nih.gov/30053278/?dopt=Abstract)
15. [Study Details](https://clinicaltrials.gov/study/NCT02349282)
16. [No effect of 25-hydroxyvitamin D supplementation on the skeletal muscle transcriptome in vitamin D deficient frail older adults - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6540468)
17. [No effect of 25-hydroxyvitamin D supplementation on the skeletal muscle transcriptome in vitamin D deficient frail older adults](https://link.springer.com/article/10.1186/s12877-019-1156-5)
18. [No effect of 25-hydroxyvitamin D supplementation on the skeletal muscle transcriptome in vitamin D deficient frail older adults](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6540468/)
19. [Effect of vitamin D on endothelial and ventricular function in chronic heart failure patients: A prospective, randomized, placebo-controlled trial - PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9302363)
20. <https://pmc.ncbi.nlm.nih.gov/articles/PMC13585618>
21. [Checking your browser - reCAPTCHA](https://clinicaltrials.gov/study/NCT04578470)
