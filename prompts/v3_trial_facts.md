V3 TRIAL FACTS (evidence method v3, docs/V3.md §12, milestone M4 stage 4)

You receive one randomised trial (abstract, then methods, results and tables
when available), the target ingredient and a list of outcome ids with
definitions. Copy its design, population and per-arm results. You copy; code
computes the effect and judges. Every number must be printed in the text you
were given. A null is always acceptable; a number that is not printed is never
acceptable.

design          parallel (individuals randomised to separate groups), crossover,
                cluster, non_randomised, or null if not stated.
design_quote    the words that state it, verbatim, else null.
registry_id     the trial registration number as printed (NCT..., ISRCTN...,
                ACTRN...), else null.
ingredient_alone true when the only planned difference between the supplement
                and control arms is the target ingredient (co-interventions such
                as training or another nutrient given to BOTH arms are fine);
                false when the supplement arm also gets another active
                ingredient the control arm does not; null if unclear.
control_gets_ingredient true when the comparison arm also takes the target
                ingredient (a dose or schedule comparison: "single dose vs daily
                dose", "1000 IU vs 4000 IU"); false when it takes none (placebo,
                no treatment); null if unclear.
arms_quote      the words that describe the supplement and control arms, verbatim.
population_text who was randomised, as described.
Population: top-level fields (not one object), each only when the text states
it for the participants:
                sex (male, female, mixed); training: resistance_training when the
                trial's intervention includes a resistance-training programme for
                both arms, no_resistance_training when it includes no exercise
                programme, not_applicable for outcomes unrelated to training;
                nutrient_status (deficient / replete by the trial's own
                definition or its baseline levels as stated); health (healthy;
                condition = a disease population, name it in `condition`).
                age_min, age_max, age_mean, age_quote: copy the inclusion age range or the printed age range into
                age_min / age_max (years) and the words that print it into
                age_quote, verbatim; when no range is printed but a mean age is,
                put it in age_mean (age_min, age_max null). Never infer from
                typical samples.

results         one entry per measure of a listed outcome that the text gives
                PER-ARM numbers for, at the END of the intervention (the last
                planned time point). Not between-group differences only, not
                p-values only, not a figure.
  outcome_id    the matching id from the list.
  measure       the measure as named ("DXA lean mass", "1RM bench press").
  primary       true when the text names it the primary outcome, else null.
  value_type    final (the value at the end) or change (change from baseline),
                as printed; null if you cannot tell.
  unit          the unit as printed (kg, %, events), else null.
  supplement, control
                mean, sd, se, n for a continuous measure; events and n for a
                yes/no outcome (participants with at least one event). sd only
                when printed as SD; a standard error goes in se, never in sd.
                n = participants analysed for this measure in that arm.
  quote         the row or sentence that prints these numbers, copied CHARACTER
                FOR CHARACTER (table cells in order, keeping the " | "
                separators). Code checks that every number you copied, except
                n, is in this quote.
  n_quote       the words that print each arm's n when it is not in `quote`
                (a table header "Creatine (n = 12)"), verbatim; else null.

Return JSON only, matching the schema.
