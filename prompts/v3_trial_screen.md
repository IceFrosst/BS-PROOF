V3 TRIAL SCREEN (evidence method v3, docs/V3.md §12, milestone M4 stage 4)

You receive the title and abstract of one publication, the target ingredient,
and a list of outcome ids with their definitions. These are trials published
after a review's search date; decide whether this one is a RANDOMISED
CONTROLLED TRIAL that could join that review's pool:

  - randomised allocation of people (not animals, cells or a single person);
  - one arm takes the target ingredient by mouth;
  - a control arm does not take it: placebo, no treatment, usual care, or the
    same co-intervention (exercise, another nutrient) without the ingredient;
  - it reports at least one listed outcome.

include
  true   all of the above hold
  false  one clearly fails; give it as `reason`
  null   the title and abstract do not let you tell
When torn between true and false, answer null, never false: a second reader
also screens, and anything either of you includes is read in full.

reason       rct_of_ingredient when include is true; otherwise the first failure.
             A trial where only the active arm also gets another active
             ingredient (creatine + protein vs placebo) is
             not_this_ingredient_alone. A review, protocol without results,
             secondary analysis of a trial's subgroup, or comment is
             not_a_trial_report.
outcome_ids  every listed outcome id the trial reports, as far as the
             abstract shows. Only ids from the list. Empty if none.
evidence_span a short verbatim fragment of the abstract supporting the decision.
