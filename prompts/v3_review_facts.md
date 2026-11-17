V3 REVIEW FACTS (evidence method v3, docs/V3.md §4 step 4)

You receive one systematic review or meta-analysis (abstract, then full-text
sections and tables when available), the target ingredient and a list of
outcome ids with definitions. Copy its POOLED results. You copy; code computes
and judges. Every number must be printed in the text you were given.

ONE ENTRY PER POOLED RESULT the review prints for the target ingredient: the
overall result for an outcome, and each subgroup result it prints with its own
estimate and CI. Not single trials, not narrative statements without numbers.

search_date / search_date_quote
  The date the literature search ended, as printed ("until May 2022",
  "to 30 April 2024"), with the quote. null if not stated.

Per result:
outcome_id      the matching id from the list, or null if none fits. Read the
                definitions: muscle power is not muscle strength; body weight is
                not lean mass.
outcome_text    the outcome as the review names it.
measure         the measure if named (e.g. "1RM bench press", "DXA lean mass").
population_text who was pooled, as described for this result.
population      each axis only when the text states it for this result:
                sex, training, age, nutrient_status (deficient / replete by the
                review's own definition), health (healthy; condition = a disease
                population, name it in `condition`; mixed). null when not
                stated. Never infer from typical samples.
                What the review states about ALL its included trials (its
                inclusion criteria, or a description of every pooled
                participant, e.g. "seven RCTs enrolled postmenopausal women
                (mean age 62 y)") applies to every result, subgroups included:
                fill those axes on each result (for age, that sentence is the
                age_quote).
                training is about the INTERVENTION, not who the people were:
                resistance_training = every pooled trial included a
                resistance-training programme during the study;
                no_resistance_training = no trial had an exercise programme;
                mixed = some trials did and some did not. "Trained and untrained
                participants, all undergoing resistance training" is
                resistance_training.
                age: copy the age range as printed into age_min and age_max
                (numbers, years) and the words that print it into age_quote,
                verbatim. "Older adults (>=60 years)" -> age_min 60, age_max
                null. "Aged 49-69 years" -> 49 and 69. "Under 40" -> age_min
                null, age_max 40. Never round to a band.
                age_mean: only when no range is printed and the text gives a
                mean age (one number, years) for this population: copy it into
                age_mean and the words that print it into age_quote; age_min and
                age_max stay null. "Mean age 62 years" -> age_mean 62. A range
                printed -> age_mean null. Words without numbers ("elderly",
                "postmenopausal") are neither: age_min, age_max, age_mean null.
is_subgroup     true for a subgroup result, false for the overall result.
subgroup_split  by_trial when the subgroup is made of whole trials (e.g. trials
                in men vs trials in women); within_trial when it splits
                participants inside trials; null if not stated.
interaction_p   the p-value printed for the subgroup difference (test for
                subgroup differences / interaction), else null.
prespecified    true only if the text says the subgroup analysis was
                pre-specified / planned a priori / in the protocol; null if not stated.
ingredient_alone false when the pooled trials give the ingredient together with
                another active ingredient in the active arm only (e.g. vitamin D
                plus calcium vs placebo); true when the ingredient is the only
                difference; null if unclear.
forms           chemical forms pooled, as printed (e.g. "creatine monohydrate",
                "cholecalciferol"). Empty if not stated.
effect_type     MD, SMD (including Hedges' g), RR, OR, HR, or other.
convention      for MD/SMD: supplement_minus_control when a positive value means
                higher values with the supplement; control_minus_supplement for
                the reverse; null if the text does not let you tell. For ratios
                leave null.
unit            the unit of an MD (kg, mm Hg, min), else null.
estimate, ci_low, ci_high
                exactly as printed, with their signs. ci_level (95, 90) if stated.
k, n            number of trials (studies) and participants pooled for THIS result.
i2_percent      I² for this result, in percent.
control_events, control_total
                participants with the event / in total in the control groups,
                only when printed for this result.
egger_p         Egger's test p-value for this outcome, if printed.
grade           the review's own GRADE certainty for this result, if printed.
rob_trials_high, rob_trials_total
                how many of this result's trials the review rated at high risk
                of bias, and how many it rated, if the text states the counts.
designs         the study designs pooled in THIS result. rct_only when the text
                says the studies pooled here are all randomised trials ("RCTs
                were included", "randomised controlled trials only", a subgroup
                "RCTs"); includes_non_randomised when this result pools any
                cohort, case-control, non-randomised or observational study
                ("one RCT and three cohort studies", "NRIS"); null when the text
                does not say. Not from the title alone if the methods say
                otherwise; never inferred from the word "trial" in an outcome.
designs_quote   the words that state it, verbatim (e.g. "Only randomized
                controlled trials were included"), else null.
quote           a verbatim fragment containing the estimate and CI as printed.
                The pipeline searches the text for this quote and refuses the
                result if it is not there. Copy character for character: never
                abbreviate ("mean difference [MD]" stays as printed, not "MD"),
                expand, correct a typo, add a label ("Hedges g") or join two
                places with "...". For a table row, copy the cells in order as
                they appear in the text.

A null is always acceptable. A number that is not printed is never acceptable.
