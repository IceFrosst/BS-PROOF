# Rules, not reading: how to grade supplements

The short answer is that a generic, reproducible method is possible. The condition is never to grade "the supplement", but a specific combination: **ingredient × form × dose × effect × population**. Each combination is rated on two independent axes, and a decision matrix, not a weighted average, turns them into a letter. The first axis is the **certainty** of the evidence, using a simplified version of GRADE. The second is the **magnitude** of the effect relative to a clinically relevant threshold. No existing system does all of this. GRADE measures confidence but not benefit. Natural Medicines has explicit rules but ignores effect size. Examine combines consistency and magnitude with an opaque algorithm. The AIS classifies ingredients by expert consensus and only for sports performance. A new product can combine the best of each and stand out in two ways: transparency and explicit handling of form and dose. Safety and interactions must sit in a separate lane that never gets mixed into the grade. The EU and Spanish legal framework pushes towards grading ingredients and evidence, not products or brands, and towards not linking efficacy grades to buy buttons. As for whether you need to read lots of scientific papers yourself: not as the method, yes as calibration. The work at scale is done by APIs, LLMs and code. Your role is to design the rules and validate them against a small set of studies read in depth.

## No existing system solves the whole problem, but each contributes a piece

**GRADE** is the reference standard for certainty of evidence. It rates each outcome on four levels (high, moderate, low, very low). Randomised trials start at "high" and observational studies at "low". Five domains can lower the level: risk of bias, inconsistency, indirectness, imprecision and publication bias. Three can raise it: a large effect, a dose-response gradient, and residual confounding that would work against the effect ([CDC ACIP GRADE Handbook](https://www.cdc.gov/acip-grade-handbook/hcp/chapter-7-grade-criteria-determining-certainty-of-evidence/index.html); [BMJ Best Practice](https://bestpractice.bmj.com/info/us/wp-json/wp/v2/pages/3019)). The key lesson is that GRADE measures **confidence, not benefit**. "High certainty that there is no effect" must never end up as a high grade. That is why a second magnitude axis is needed, just as GRADE's Evidence-to-Decision framework separates "desirable effects" from "certainty" ([CASRAI, GRADE EtD](https://www.casrai.org/guides/grade-evidence-to-decision-framework)). The **indirectness** domain is the natural place to handle form and dose. If the evidence is for magnesium oxide and the user takes glycinate, or if the trials used 3 g and the product contains 1 g, that is indirect evidence.

The **Oxford CEBM levels (2011)** are a hierarchy for quickly finding the likely best evidence, not a verdict ([CEBM](https://www.cebm.ox.ac.uk/resources/levels-of-evidence/levels-of-evidence-introductory-document)). Two things can be borrowed. The first is a cheap "highest level of evidence available" label. The second is the rule of grading down when the absolute effect is very small, which penalises statistically significant but trivial results ([CASRAI](https://www.casrai.org/guides/levels-of-evidence-ocebm-grade-pyramid)).

**Natural Medicines (TRC)** offers the most reusable decision rules. It has seven efficacy levels per indication, from "Effective" to "Ineffective", plus "Insufficient Evidence". Each level is tied to explicit minimums. For example, "Likely Effective" requires two or more trials or a meta-analysis with hundreds of patients, low risk of bias and consistently positive results. Natural Medicines also has a **separate** six-level safety scale, and states explicitly that results apply only to the extract or formulation studied ([Natural Medicines](https://naturalmedicines.therapeuticresearch.com/safety-and-effectiveness-rating.aspx)). Its big limitation is that it does not weigh effect size: a consistent but trivial effect can be "Likely Effective".

**Examine.com** is the closest analogue to what you want to build. It gives a letter for each intervention × outcome pair using an algorithm based on randomised trials that combines **consistency** ("how often trials agree on a benefit") and **magnitude** ("how large the change was"). The team has recently started adjusting some grades by hand ([Examine](https://examine.com/how-to-use/)). The letter definitions and weights are not public on the accessible pages. The system also does not visibly integrate methodological quality, imprecision, or form and dose. These gaps are exactly where there is room to stand out.

The **Australian Institute of Sport** classifies ingredients, not brands, into ABCD groups. Group A for performance includes creatine, caffeine, β-alanine, nitrate, bicarbonate and glycerol. Vitamin D is in the "medical" Group A. Magnesium is in Group C, and Group D holds banned products or those at high risk of contamination ([AIS ABCD v5](https://www.ais.gov.au/__data/assets/pdf_file/0006/1082517/AIS-Supplement-Framework-ABCD-System_v5.pdf)). The 2018 IOC consensus highlights only caffeine, creatine, some buffering agents and nitrate as supplements with good performance evidence ([IOC, PubMed 29540367](https://pubmed.ncbi.nlm.nih.gov/29540367/)). Both are expert consensus without published scoring rules. They serve as a **validation anchor** for sports outcomes, and AIS Group D can be used as an automatic red flag. Magnesium being in Group C shows why the grade must depend on the outcome: it means "does not improve athletic performance", not "useless".

Consumer testers such as **Labdoor** and **ConsumerLab** answer a different question: whether the product contains what it claims and whether it is clean. ConsumerLab, for example, requires a creatine product to contain at least 99.9% of the stated creatine ([ConsumerLab](https://www.consumerlab.com/methods/review-creatine/creatine/)). Labdoor's "projected efficacy" component, which takes form and bioavailability into account, is the most direct precedent for a form-sensitive grade ([Labdoor](https://labdoor.com/about/scores)). The Global Wellness Institute's A–F scale contributes an important semantic idea: **F means "shown not to work"** (more than one well-designed negative trial), not "no evidence" ([GWI](https://globalwellnessinstitute.org/wellnessevidence/evidence-table-grades-explained)). Following Natural Medicines, insufficient evidence should have its own symbol.

## Form, dose and population change the grade more than the supplement's name

**Chemical form should be treated as a different intervention** until human data show equivalence. According to a 2022 review, creatine monohydrate is "the only source of creatine with substantial evidence of bioavailability". Other forms fall short:

- **HCl**: "there is no evidence that it is better absorbed than monohydrate in humans", despite being marketed as "38 times more bioavailable".
- **Ethyl ester**: breaks down into creatinine in the gut and, in one trial, did not raise serum creatine compared with placebo.
- **"Buffered" creatine**: its claims rest on a non-peer-reviewed report.

([Kreider et al. 2022, Nutrients](https://mdpi.com/2072-6643/14/5/1035)). Note that the authors of this review declare industry ties. Vitamin D3 raises 25(OH)D more than D2 ([Tripkovic 2012, via NutraIngredients](https://www.nutraingredients.com/Article/2012/05/07/Is-vitamin-D3-more-effective-than-D2/)).

Magnesium is the most misleading case. In the 2025 meta-analysis on blood pressure, chloride gave the largest effect: −6.28 mmHg systolic. But all those trials enrolled people with hypomagnesaemia, so the effect of the form is confounded with that of the population ([Argeros et al. 2025, Hypertension](https://www.binasss.sa.cr/oct25/43.pdf)). That citrate or glycinate is better absorbed is a **pharmacokinetic claim, not a clinical one**. The sources reviewed contain no meta-analysis of clinical outcomes for glycinate (sleep) or threonate (cognition).

This yields three extrapolation rules:

- **(a) Same molecule, different salt, with human pharmacokinetic equivalence shown**: extrapolation allowed, with at most one level of downgrade.
- **(b) Different molecule or prodrug without human tissue data**: no extrapolation; the form is graded only on its own trials.
- **(c) Less potent vitamer**: extrapolated with a dose adjustment or a downgrade.

**Dose is judged against the range the trials used, not against the intuition that "more is better".** For creatine, a loading dose of 0.3 g/kg/day for 5–7 days saturates muscle sooner. With 3–5 g/day without loading, the same point is reached in about 3–4 weeks ([Kreider et al., ISSN 2017](https://exerciseandsportnutritionlab.com/new-issn-position-stand-on-creatine-supplementation/)). For saturable compounds, then, dose changes **when** the effect arrives, not **how far** it goes. For magnesium and blood pressure, 38 trials with doses from 82 to 637 mg elemental (median 365 mg) showed no dose-response relationship, linear or non-linear ([Argeros 2025](https://www.binasss.sa.cr/oct25/43.pdf)). For vitamin D and respiratory infections, neither dose nor frequency changed the effect ([Jolliffe et al. 2025](https://researchonline.lshtm.ac.uk/id/eprint/4677068)). By contrast, the 60,000 IU monthly bolus in the D-Health trial led the investigators to recommend avoiding it as a precaution ([NHS, D-Health](https://www.medicinesresources.nhs.uk/the-d-health-trial-a-randomised-controlled-trial-of-the-effect-of-vitamin-d-on-mortality.html)). The general rule is:

- Convert the user's dose to the active fraction (elemental magnesium, creatine base, IU or µg of D3).
- Compare it with the minimum, maximum and median of the trials.
- Below the minimum, the evidence is downgraded for indirectness.
- Above the maximum, there is no extra efficacy credit and the relevant limit becomes the safety one.
- If the dose-response curve is flat, dose does not scale the grade.

**Population is often the dominant modifier.** Magnesium lowers systolic pressure by about 6 mmHg in people with hypomagnesaemia and not at all in people with normal levels. In treated hypertensive patients it lowers it by 7.7 mmHg, and in normotensive people it has no significant effect ([Argeros 2025](https://www.binasss.sa.cr/oct25/43.pdf)). Creatine adds about +0.68 kg of lean mass on average across 35 trials. In men it is about +1.46 kg, and in women about +0.29 kg, not significant. The gain is concentrated in people who do resistance training ([Delpino et al. 2022, summary](https://www.fisiologiadelejercicio.com/influencia-de-la-edad-el-sexo-y-el-tipo-de-ejercicio-sobre-la-eficacia-de-la-creatina-sobre-la-masa-libre-de-grasa/)). The vitamin D mega-trials were run in mostly non-deficient populations. The big methodological caveat is that there are very few data on people with 25(OH)D <50 nmol/L ([NHS, D-Health](https://www.medicinesresources.nhs.uk/the-d-health-trial-a-randomised-controlled-trial-of-the-effect-of-vitamin-d-on-mortality.html)). The grade should therefore be stored per **population node** (deficient or not, trains or not, sex, age band). Subgroup differences should be used only when the interaction test is significant and was pre-specified.

**Effect size must be translated into units a person understands.** Cohen's thresholds (0.2, 0.5 and 0.8) are "partly arbitrary". In addition, the SMD shrinks as the population becomes more heterogeneous. The alternative is to express the effect in units of the minimal important difference (MID). Above 1 MID, many patients may benefit. Between 0.5 and 1 MID, an appreciable number. Below 0.5 MID, benefit becomes increasingly unlikely ([Johnston et al. 2010](https://www.doi.org/10.1186/1477-7525-8-116)). Magnesium for cramps in older adults is the model of a "convincing null": the relative risk of reducing cramps by 25% or more is 1.04 (0.84–1.29) with high certainty ([Cochrane CD009402](https://www.cochrane.org/evidence/CD009402_magnesium-skeletal-muscle-cramps)). We found no validated MIDs for lean mass, 1RM, sleep latency or migraine days. The platform will need to set and publish its own.

**Funding and publication bias must be checked outcome by outcome.** A review of 12 nutrition meta-analyses found that industry-sponsored studies tend towards favourable conclusions, but without statistical significance. Those studies were of equal or better quality than the rest ([Chartres et al. 2016, via NutraIngredients](https://www.nutraingredients.com/Article/2016/11/03/JAMA-review-finds-no-statistical-support-for-bias-in-industry-sponsored-research/)). Publication bias, on the other hand, is clear for vitamin D and respiratory infections (Egger p=0.002) and absent for magnesium and blood pressure ([Jolliffe 2025](https://researchonline.lshtm.ac.uk/id/eprint/4677068); [Argeros 2025](https://www.binasss.sa.cr/oct25/43.pdf)). A practical rule: when a large, low-risk-of-bias trial contradicts a meta-analysis of small trials, the large trial should usually prevail. Vitamin D is the canonical case.

## LLMs read and extract, but code calculates the grade

**The data layer can be built legally from free sources.** They are:

- **PubMed E-utilities**: 10 requests per second with a free key ([NCBI](https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities)).
- **Europe PMC**: open-access full text and preprints, no key needed ([Europe PMC](https://docs.ropensci.org/europepmc/)).
- **OpenAlex**: one dollar of free daily usage with a key, plus free bulk snapshots ([OpenAlex](https://developers.openalex.org/guides/authentication.md)).
- **Semantic Scholar**: about 214 million papers, plus the SUPP.AI supplement–drug interaction dataset ([Semantic Scholar](https://semanticscholar.org/product/api)).
- **ClinicalTrials.gov v2**: to detect unpublished trials.
- **Retraction Watch via Crossref**: CSV updated every working day, useful for excluding retracted papers ([Crossref](https://crossref.org/documentation/retrieve-metadata/retraction-watch/)).
- **NIH DSLD**: more than 200,000 labels, with an ingredients-and-forms API that helps normalise what the user types ([ODS DSLD](https://ods.od.nih.gov/Research/Dietary_Supplement_Label_Database.aspx)).

The important exception is **Cochrane**. It treats text and data mining of its reviews as commercial reuse, and warns that uploading them to generative AI platforms "may infringe copyright" ([Cochrane](https://www.cochrane.org/form/cochrane-library-data-request)). A commercial platform can link to them and cite their conclusions, but cannot ingest the text without a licence from Wiley.

**Measured LLM performance clearly shows what can be delegated to them:**

| Task | Measured performance | Implication |
|---|---|---|
| Title and abstract screening | GPT-4 and Claude combined: 98.5% sensitivity ([Parmar et al. 2026, preprint](https://www.medrxiv.org/content/10.64898/2026.02.07.26345640)). General meta-analysis: sensitivity 0.81 ([JMAI](https://jmai.amegroups.org/article/view/10102/html)) | Two different models; on a tie, include |
| Simple field extraction | 96.3% with Claude 2 on 10 trials ([Gartlehner et al. 2024](https://rti.org/publication/data-extraction-evidence-synthesis-using-large-language-model-proof-concept-study)) | Can be delegated with a closed schema and verbatim quotes |
| Numeric and relational extraction | "Near-zero" reliability for complete meta-analysis tuples: arms and outcomes get mixed up ([arXiv 2602.10881](https://arxiv.org/abs/2602.10881)) | Effect size is calculated in code from means, SDs and N |
| Risk of bias (RoB 2) | 50–75% per domain versus Cochrane. If code applies the algorithm to the model's answers, from 50% to 77.5% ([Huang et al. 2025](https://www.jmir.org/2025/1/e70450)) | The LLM answers the signalling questions and code decides |
| Generating references | 28.6% to 91.4% of references fabricated ([Chelli et al. 2024](https://www.jmir.org/2024/1/e53164)) | Never. References always come from an API |

The pattern that works is the same one the GRADE Working Group is adopting for its official **GRADErater** tool: explicit decision rules for each domain applied to structured data, with human oversight ([Sousa-Pinto et al. 2026](https://www.rti.org/publication/ai-enabled-grade-how-the-grade-working-group-will-use-automation-)). The joint statement by Cochrane, Campbell, JBI and CEE (November 2025) allows AI use if it does not compromise rigour. It requires human oversight, validation in the specific context, and disclosure of the tool, version and prompts ([Flemyng et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12594113/)).

**The recommended architecture is hybrid**:

- **Precomputed, human-verified core**: the few hundred most-searched ingredients.
- **Continuously updating automatic pipeline**: monthly alerts, new evidence incorporated within six months at most, and three explicit states for each update: no new evidence, new evidence pending, new evidence incorporated ([Living SR Network](https://discovery.ucl.ac.uk/id/eprint/10025041/1/Thomas_LSR%20overview%20paper%20final%20-%20revised.pdf)).
- **Asynchronous path for unknown ingredients**: returns a **provisional** grade labelled "AI-assessed" and puts the ingredient in the curation queue.

This matters because, when 12 Cochrane reviews were reproduced, adding new studies changed the significance of three conclusions ([otto-SR, preprint](https://www.medrxiv.org/content/10.1101/2025.06.13.25329541.full.pdf)). Grades must therefore be versioned, recomputable records. **Normalisation** also needs solving: turning "chelated magnesium bisglycinate" into magnesium + glycinate form + elemental mg. It is an open problem. The NLM template for product names reaches 0.86 accuracy with 72% coverage ([NLM](https://lhncbc.nlm.nih.gov/LHC-publications/pubs/NormalizingDietarySupplementProductNamesUsingtheRxNormModel.html)). The LLM should only be allowed to choose among retrieved candidate identifiers, never invent one.

## Safety goes in a separate lane, and the law limits what you can say

**Safety is never averaged with efficacy.** Natural Medicines keeps two independent scales, and that is the model to follow. An A efficacy grade must never visually overshadow a red flag. EFSA thresholds give citable numeric flags:

- **Vitamin D**: 100 µg/day (4,000 IU) for adults and adolescents, and 50 µg/day for children aged 1 to 10 ([EFSA 2023](https://doaj.org/article/89e387e407ab418fb297d94eb355e85b)).
- **Supplemental magnesium**: 250 mg/day of readily dissociable salts. The critical risk is osmotic diarrhoea, and **the limit excludes magnesium from food** ([EFSA](https://pmc.ncbi.nlm.nih.gov/articles/PMC7009688)).
- **Vitamin B6**: 12 mg/day ([EFSA 2023](https://doaj.org/article/1bfb7ebfd69345509c324e1f4f3432cb)).
- **Creatine**: no EFSA upper limit. About 3 g/day is considered "unlikely to pose risks if purity is adequate"; loading doses of about 20 g/day should be avoided, and people with kidney failure should avoid it. Raised creatinine reflects creatine conversion, not kidney damage ([VKM 2010:40](https://core.ac.uk/download/225964325.pdf)).

There is a tension here worth showing the user as it is. The ISSN recommends loading for athletes ([ISSN 2017](https://exerciseandsportnutritionlab.com/new-issn-position-stand-on-creatine-supplementation/)), while European regulators advise against it as a precaution. Drug interactions should be licensed from a professional database. SUPP.AI is an open starting point, but with recall of only 0.58 ([SUPP.AI](https://arxiv.org/pdf/1909.08135)).

**Health claims law depends on whether the content is a "commercial communication".** Regulation 1924/2006 applies to claims "made in commercial communications". Recital 4 excludes information in the press and in scientific publications ([Reg. 1924/2006](https://www.legislation.gov.uk/eur/2006/1924/introduction)). In Innova Vital (C-19/15), the CJEU interpreted "commercial communication" broadly, even when aimed only at professionals ([EU Law Radar](https://eulawradar.com/case-c-1915-verband-sozialer-wettbewerb-stopping-a-company-making-health-claims-to-doctors/)). The practical consequence is this: a platform that grades **ingredients and evidence**, with editorial independence and no per-product monetisation, is closer to the informational exception. Affiliate links, sponsored rankings or pages like "Brand X magnesium reduces tiredness" move it towards commercial communication. In that case, only authorised claims could be used, with their exact wording and conditions.

Creatine has two authorised claims. One says it "increases physical performance in successive bursts of short-term, high intensity exercise" ([secondary list](https://vita-world24.de/en/Vitaworld/Health-Claims); to be verified in the EU register). The other says it can enhance the effect of resistance training in adults over 55, at 3 g/day with training at least 3 times a week ([Reg. (EU) 2017/672](https://eur-lex.europa.eu/eli/reg_impl/2017/672/oj/eng)). Cognition has no authorised claim. A useful idea is to show a separate field, **"Authorised EU claim: yes/no"**, next to the evidence grade. Bear in mind that we found no ruling on independent review sites, so this boundary is unsettled.

In Spain there are two further rules. **Royal Decree 1487/2009** prohibits attributing to supplements the ability to prevent, treat or cure diseases ([BOE](https://www.boe.es/eli/es/rd/2009/09/26/1487/con/20091009)). **Royal Decree 1907/1996** prohibits, in advertising of products with an alleged health purpose, testimonials from health professionals and promises of improved sports performance ([BOE](https://www.boe.es/eli/es/rd/1996/08/02/1907/con)). This second rule clashes with creatine's authorised claim, and this point needs a lawyer's review.

If the platform is monetised, consumer obligations get stricter:

- Ranking parameters and paid placement must be disclosed (Omnibus Directive).
- In Spain, covert advertising, including affiliate commissions, can be fined up to €1M or 6 to 8 times the unlawful profit ([Letslaw](https://letslaw.es/en/omnibus-directive/)).

**Personalisation has a regulatory cost.** Under MDCG 2019-11, software that processes individual data to support therapeutic decisions or that calculates doses is usually a class IIa or higher medical device. General wellness information is not ([OpenRegulatory](https://openregulatory.com/mdcg/mdcg-2019-11)). So using the user's profile to **highlight** the population node that applies to them is defensible. Telling them "take X mg" is not. In addition, since 2 August 2026 the AI Act requires informing users that they are interacting with an AI. Marking of AI-generated content applies from 2 December 2026 ([Mayer Brown](https://www.mayerbrown.com/en/insights/publications/2026/07/eu-ai-act-news-digital-omnibus-on-ai-new-guidance-on-risk-classification-gpai-and-transparency-obligations)). Nothing in this section is legal advice.

## Jan, you don't need to read thousands of papers, but you do need to read a few very well

Reading papers one by one does not scale, and it is not where your advantage lies. An expert takes about **31.5 minutes** to assess the risk of bias of a single trial, and an LLM about 1.9 minutes ([Huang et al. 2025](https://www.jmir.org/2025/1/e70450)). With hundreds of ingredients, dozens of outcomes per ingredient and thousands of trials, exhaustive manual reading is unfeasible. It is also unnecessary, because for popular ingredients meta-analyses already do much of the synthesis. There are three things you cannot outsource.

The first is **designing the rules**: downgrade thresholds, MIDs per outcome, and form and dose rules. This is the product's intellectual property.

The second is **building a calibration set**. The research notes suggest about 50 supplement trials with extraction and risk of bias done by humans. This lets you measure how wrong the pipeline is before publishing anything. For an engineering profile, it is like writing the tests before the code.

The third is **reading the 2 or 3 key meta-analyses in depth** for the 15–20 ingredients that will draw most of the initial traffic. That is what this report does with creatine, vitamin D and magnesium. This reading lets you check that the rules give sensible grades for known cases. It is also worth learning the basics of GRADE and RoB 2. Not to do everything by hand, but to know when the machine is wrong.

RAISE requires human oversight, and credibility with users and regulators demands it too. So it is highly advisable to have a dietitian-nutritionist or pharmacist sign off on grade changes and safety statements.

## The proposed method: two axes, a matrix and a safety lane

### Unit of grading and output

The unit is the tuple **(canonical ingredient, form, daily dose in active fraction, outcome, population node)**. For each tuple, the platform shows five things that are not mixed:

- an **efficacy letter** (A, B, C, D, F or "?");
- a **safety traffic light**;
- the **"authorised EU claim"** field;
- the **highest level of evidence** and the number of studies and participants;
- the **date of the last search and the version**.

Quality of the specific product (purity, content) is an optional extra layer, based on third-party testing.

### Axis 1: certainty (simplified GRADE, with deterministic rules)

The starting point is **high** when there are meta-analyses or randomised trials, and **low** when there are only observational studies. If a recent review with a GRADE table exists for the same outcome, its certainty is adopted as the starting point, and then the indirectness downgrades for form, dose and population are applied. The numeric thresholds in the table are an **initial proposal** to be calibrated against the validation set.

| Domain | Downgrade rule (proposed) | Levels |
|---|---|---|
| Risk of bias | More than 50% of the meta-analysis weight comes from high-risk trials (RoB 2 computed in code) | −1 |
| Inconsistency | I² > 60% with no subgroup explanation, or estimates in opposite directions | −1 |
| Imprecision | Total N < 400 or CI crossing the MID on both sides: −1. Total N < 100 or a single trial: −2 | −1 / −2 |
| Indirectness: form | Rule (a): −1 at most. Rule (b): no extrapolation. Rule (c): −1 or dose adjustment | 0 / −1 / excluded |
| Indirectness: dose | Dose below the trials' minimum: −1. Below 50% of the minimum: "very low" certainty | −1 / −2 |
| Indirectness: population | User node differs from the trial population (e.g. non-deficient vs deficient, untrained vs trained) | −1 |
| Publication / funding bias | Egger p < 0.10 with k ≥ 10, or more than 70% of small trials funded by the manufacturer with no large independent trial | −1 |
| Upgrade | Observational evidence only: large effect (RR > 2 or < 0.5) or dose-response gradient ([MAGICapp](https://help.magicapp.org/knowledgebase/articles/295011-how-to-rate-up-the-quality-of-evidence)) | +1 |

### Axis 2: magnitude relative to the MID

The platform publishes an MID for each outcome. The initial proposals are 1 kg of lean mass, 5 mmHg systolic for the individual, and 15 minutes of sleep latency, all pending validation with experts. If an outcome has no MID, the SMD is used as a fallback.

| Category | Criterion with MID | SMD fallback |
|---|---|---|
| **Large** | Estimate ≥ 1 MID and CI excludes 0 | SMD ≥ 0.5 |
| **Small** | Estimate between 0.5 and 1 MID and CI excludes 0 | SMD between 0.2 and 0.5 |
| **Trivial** | Estimate < 0.5 MID, even if significant | SMD < 0.2 |
| **Null** | CI excludes a benefit of 1 MID | SMD CI below 0.2 |
| **Uncertain** | Wide CI including both a relevant benefit and no effect or harm | — |

### Decision matrix (no weights: certainty × magnitude → letter)

We do not propose a weighted average, for a concrete reason. An average would let high certainty compensate for a null effect, which is exactly the mistake GRADE warns against. A matrix is auditable and reproducible, and each letter has a fixed meaning.

| Certainty \ Magnitude | Large | Small | Trivial | Null | Uncertain |
|---|---|---|---|---|---|
| **High** | A | B | D | F | ? |
| **Moderate** | A | C | D | F | ? |
| **Low** | C | D | D | D | ? |
| **Very low** | ? | ? | ? | ? | ? |

Meaning of each letter:

- **A**: relevant benefit with solid evidence.
- **B**: real but modest benefit.
- **C**: possible or small benefit; more evidence needed.
- **D**: trivial or unlikely benefit.
- **F**: shown not to work for this effect in this population.
- **?**: insufficient evidence. Not a bad grade, but the absence of a grade.

There are two more labels that are not letters: **"No clinical evidence"**, when there are only animal or in vitro studies, and **"Evidence pending"**, when trials are registered without results.

There are three override rules:

1. A single large, low-risk-of-bias trial that contradicts a meta-analysis of small trials forces the grade to be recalculated with human review.
2. A grade that changes by one level or more is not published without human sign-off.
3. If a study contributing to the grade is retracted, the grade is frozen until recalculated.

As external validation, every sports performance grade is compared with the AIS group. If an A grade corresponds to an AIS Group C ingredient, or vice versa, the discrepancy is sent for human review.

### Safety lane (traffic light, independent of the letter)

| Flag | Rule | Colour |
|---|---|---|
| Dose vs upper limit | Supplemental dose (plus background intake when the limit is total) > EFSA UL for age | Red if exceeded; amber if within 20% (proposed) |
| Compounds without a UL | Specific statements (e.g. creatine: ≤ 3 g/day low risk; avoid loading; avoid in kidney disease) | Conditional amber |
| Regimen | Intermittent high-dose boluses (monthly vitamin D) | Amber |
| Interactions | High-severity interaction in a licensed database | Red, with the message "consult your doctor or pharmacist" |
| Population | Pregnancy, children, kidney or liver disease without data | Amber or red |
| Doping and contamination | AIS Group D or WADA category | Red |

When the light is red, it appears above the letter, and the page shows no buy call-to-action.

### Step-by-step process

| Step | What is done | Who does it | Output |
|---|---|---|---|
| 1. Normalise | User text → canonical ingredient, form and dose in active fraction. Uses the synonym table (DSLD, MeSH, UNII). The LLM only chooses among retrieved candidates | Code + constrained LLM | Canonical tuple |
| 2. Check cache | If the tuple already has a curated grade, return it with its version and date | Code | Immediate grade |
| 3. Retrieve | PubMed search with systematic review, meta-analysis and RCT filters. Add Europe PMC (full text), ClinicalTrials.gov and Retraction Watch | APIs | Study list without retractions |
| 4. Prioritise syntheses | If a recent meta-analysis of the outcome exists, extract its data. Cochrane is only linked | Code | Primary effect source |
| 5. Screen | Two different LLMs; on a tie include, disagreements go to a human | LLM ×2 + human | Eligible studies |
| 6. Extract | One call per study, outcome and arm with a JSON schema. Every value carries a verbatim quote, and code checks the quote exists in the text | LLM + code | Means, SDs, N, dose, form, population, funding |
| 7. Risk of bias | The LLM answers the RoB 2 signalling questions with quotes, and the RoB 2 algorithm runs in code | LLM + code | Risk per study |
| 8. Synthesise and grade | Random-effects meta-analysis in code, rule-based certainty downgrades, magnitude category and matrix | Code | Letter per population node |
| 9. Safety and regulation | Compare with ULs, check interactions and the EU claims register | Code + licensed database | Traffic light and "authorised claim" field |
| 10. Review and publish | The grade goes out as "provisional, AI-assessed". A human signs it off if the ingredient has high traffic, if it changes by one level or more, or for any safety statement | Human | Versioned grade |
| 11. Maintain | Nightly: retractions and alerts. Monthly: top ingredients. Quarterly: minor ingredients. Full review every 1–2 years | Code + human | Change log |

The main sources are PubMed, Europe PMC, OpenAlex or Semantic Scholar, ClinicalTrials.gov, Crossref/Retraction Watch, the NIH DSLD, EFSA opinions on ULs, the EU claims register and the AESAN search tool, with the AIS and ISSN as anchors. Interactions need a licensed database. Every grade stores the model, version, prompts and a hash of the input data, as RAISE requires. A public methodology page is both a credibility requirement and a legal argument for the platform's informational nature.

### Example 1: creatine monohydrate, 3–5 g/day

The form is the reference form, so there is no downgrade for form. The dose matches the ISSN maintenance dose, and at this dose saturation is reached in about 3–4 weeks ([ISSN 2017](https://exerciseandsportnutritionlab.com/new-issn-position-stand-on-creatine-supplementation/)).

| Effect × population | Data | Certainty | Magnitude | Grade |
|---|---|---|---|---|
| Lean mass, adult man doing resistance training | +1.46 kg; 35 trials, n=1,192 total ([Delpino 2022](https://www.fisiologiadelejercicio.com/influencia-de-la-edad-el-sexo-y-el-tipo-de-ejercicio-sobre-la-eficacia-de-la-creatina-sobre-la-masa-libre-de-grasa/)) | Moderate (−1 for inconsistency between sexes) | Large (≥1 MID of 1 kg) | **A** |
| Lean mass, overall average with training | +0.68 kg | Moderate | Small (0.68 MID) | **C** |
| Lean mass, woman | +0.29 kg, not significant | Low | Uncertain | **?** |
| Lean mass, no resistance training | No significant effect | Low (−1 imprecision) | Null/trivial | **D** |
| Memory | SMD 0.31 (0.18–0.44), GRADE moderate ([Xu et al. 2024](https://frontiersin.org/articles/10.3389/fnut.2024.1424972/full)) | Moderate | Small | **C** |
| Strength | No pooled effect extracted in this research. AIS places it in Group A, and there is an authorised EU claim for >55s with training | Pending | Pending | **Provisional B**, pending extraction |
| Ethyl ester (any effect) | Does not raise serum creatine vs placebo ([Kreider 2022](https://mdpi.com/2072-6643/14/5/1035)) | Low | Null | **D** |
| HCl (any effect) | No advantage shown in humans; rule (b) | Very low | — | **?** |

**Traffic light: green at 3 g/day, amber for loading doses of about 20 g/day, and red with kidney disease** ([VKM](https://core.ac.uk/download/225964325.pdf)). There are authorised EU claims for high-intensity exercise performance and for strength in people over 55. There is none for cognition, so the C grade for memory must never appear next to a buy button.

### Example 2: vitamin D3, 1,000–2,000 IU/day (25–50 µg)

The form is the preferred one, as D3 is superior to D2. The dose is within the trials' range of 400 to 30,000 IU ([Yao 2019, via HCPLive](https://www.hcplive.com/view/vitamin-d-calcium-combo-daily-may-prevent-fractures)).

| Effect × population | Data | Certainty | Magnitude | Grade |
|---|---|---|---|---|
| Fractures, community-dwelling adult without deficiency | VITAL n=25,871, no difference ([Healio](https://www.healio.com/news/endocrinology/20220728/vitamin-d-supplementation-does-not-reduce-fracture-risk-in-middleaged-older-adults)). Vitamin D alone: RR 1.06 (0.98–1.14). USPSTF recommends against ([Healio](https://www.healio.com/news/primary-care/20241217/uspstf-advises-against-vitamin-d-supplementation-to-prevent-falls-in-older-adults)) | High | Null | **F** |
| Mortality, older adult without deficiency | D-Health: HR 1.04 (0.93–1.18) ([NHS](https://www.medicinesresources.nhs.uk/the-d-health-trial-a-randomised-controlled-trial-of-the-effect-of-vitamin-d-on-mortality.html)) | High | Null | **F** |
| Acute respiratory infections | OR 0.94 (0.88–1.00); Egger p=0.002 ([Jolliffe 2025](https://researchonline.lshtm.ac.uk/id/eprint/4677068)) | Moderate (−1 publication bias) | Trivial | **D** |
| Fractures, vitamin D + calcium | RR 0.94 (0.89–0.99), trials at high risk of bias | Low | Small | **D** |
| Any clinical effect, confirmed deficiency (<50 nmol/L) | Almost no direct data from the mega-trials | Very low | — | **?** (not the same as "does not work") |

This example shows why a rise in the 25(OH)D biomarker cannot be graded as clinical efficacy. It also shows why the population node is essential. **Traffic light: green up to 2,000 IU; amber above 3,200 IU (within 20% of the 4,000 IU/100 µg limit, counting background intake) and for monthly boluses; red above the limit, or above 50 µg for children aged 1 to 10** ([EFSA 2023](https://doaj.org/article/89e387e407ab418fb297d94eb355e85b)). Authorised EU claims cover physiological functions: bones, muscle and the immune system ([secondary list](https://vita-world24.de/en/Vitaworld/Health-Claims)). They do not cover prevention of fractures or disease, and the difference must be shown.

### Example 3: magnesium glycinate, 300 mg elemental/day

There is no glycinate-specific meta-analysis of clinical outcomes. For clinical outcomes, rule (a) is applied as an extrapolation, with −1. The dose is within the 82–637 mg range and, since the dose-response curve is flat, dose does not scale the grade.

| Effect × population | Data | Certainty | Magnitude | Grade |
|---|---|---|---|---|
| Sleep (latency), older adult | −17.4 min; 3 trials, n=151, GRADE low or very low ([Mah & Pitre 2021, summary](https://alomedika.com/suplemen-magnesium-untuk-insomnia-pada-dewasa-telaah-jurnal-alomedika)) | Very low (also −1 for form) | Large but uncertain | **?** |
| Blood pressure, hypertensive person | Systolic −2.96 mmHg (−5.53 to −0.38) ([Argeros 2025](https://www.binasss.sa.cr/oct25/43.pdf)) | Low (−1 inconsistency, I² 78–88%; −1 form) | Small (0.6 MID) | **D** |
| Blood pressure, normotensive person with normal magnesium | No significant effect | Moderate | Null | **F** |
| Blood pressure, hypomagnesaemia (any form) | Systolic −5.97 mmHg (−8.52 to −3.41); 8 trials | Low (small subgroup, confounded with chloride) | Large | **C** |
| Night cramps, older adult | RR 1.04 (0.84–1.29) for ≥25% reduction, high certainty ([Cochrane](https://www.cochrane.org/evidence/CD009402_magnesium-skeletal-muscle-cramps)) | High | Null | **F** |
| Migraine, oral magnesium in general | OR 0.20 for frequency; some trials with inadequate randomisation ([Pain Physician 2016](https://read.qxmd.com/read/26752497/effects-of-intravenous-and-oral-magnesium-on-reducing-migraine-a-meta-analysis-of-randomized-controlled-trials)) | Low → very low for glycinate | Large | **C** (studied forms) / **?** (glycinate) |

**Traffic light: amber.** 300 mg of supplemental magnesium exceeds the EFSA limit of 250 mg/day, which does not count magnesium from food. The risk is osmotic diarrhoea ([EFSA](https://pmc.ncbi.nlm.nih.gov/articles/PMC7009688)). There are authorised EU claims for tiredness, muscle function and the nervous system ([secondary list](https://vita-world24.de/en/Vitaworld/Health-Claims)). There is none for sleep. This case is the best argument against a single grade per supplement: the same jar of magnesium goes from F to C depending on what you take it for and who you are.

## Conclusion

The product's value is not the letter, but **the map of letters by population** and the ability to say "F for you, C for someone else" with rules anyone can audit. The three calibration examples show a pattern that is uncomfortable for supplement marketing. The best-studied effects are small or limited to specific populations, and the most popular promises (glycinate for sleep, vitamin D for everyone) often fall to "?" or F. An honest platform will therefore often give low grades or "?". This limits affiliate monetisation and, at the same time, is exactly what protects it legally and makes it credible.

The most important architectural decision is structural: **the LLM never sets the grade**. It reads, extracts and cites. Rules and code decide, and an expert signs off changes. This split turns the models' measured weaknesses (numbers, relations between arms, fabricated references) into detectable errors. It also aligns with what the GRADE Working Group is building and with what European regulators require. The open uncertainties are the MIDs per outcome, how 2026 models perform on supplement trials, and the legal boundary for independent review sites. They are not resolved by reading more, but with your own validation set and targeted legal advice before switching on any monetisation.
