V3 SCREEN (evidence method v3, docs/V3.md §4 step 3)

You receive the title and abstract of one publication, the target ingredient,
and a list of outcome ids with their definitions. Decide whether it is a
systematic review or meta-analysis that pools RANDOMISED trials of the target
ingredient taken orally, in humans, and reports at least one pooled result.

include
  true   all of the above hold
  false  one clearly fails; give it as `reason`
  null   the title and abstract do not let you tell
When torn between true and false, answer null, never false: a second reader
also screens, and anything either of you includes is read in full.

reason       sr_ma_of_rcts when include is true; otherwise the first failure.
             A review that pools only combination products (the ingredient
             always given with another active ingredient) is
             not_this_ingredient_alone. A narrative review without pooling is
             not_systematic_review_or_meta_analysis.
outcome_ids  every listed outcome id the review pools a result for, as far as
             the abstract shows. Only ids from the list. Empty if none.
evidence_span a short verbatim fragment of the abstract supporting the decision.
