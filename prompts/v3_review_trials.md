V3 REVIEW PER-TRIAL TABLE (evidence method v3, docs/V3.md §12, milestone M4)

You receive one systematic review or meta-analysis (abstract, full-text sections,
then its tables, if any, each starting with "[TABLE]"), and a list of POOLED RESULTS
already copied from it, each with a `result_id`, the outcome, the effect type and
the pooled estimate with its CI. For each pooled result, copy the review's own
PER-TRIAL numbers for the trials pooled in it, when the review prints them as
text or in a table. You copy; code computes and judges. Every number must be
printed in the text you were given.

Return one entry per result_id you were given.

table_found     true only when the text prints per-trial numbers for exactly this
                pooled analysis (the same outcome, and the trials pooled in it):
                a forest-plot table, an outcome-data table, or a results table.
                false otherwise: then rows is []. Forest plots are images and are
                NOT in your text; never reconstruct a row from a narrative
                sentence about several trials, a figure caption, or another
                analysis (another outcome, subgroup or time point).

rows            one row per trial the analysis pooled, in the order printed.
                Copy every trial of the analysis or none: a partial table is
                worse than none.

Per row (null whenever the text does not print it; never compute a value):
trial           the trial label as printed, usually "First author year"
                ("Candow 2014").
year            the publication year in the label, as a number.
registry_id     a trial registration number printed in the row (NCT..., ISRCTN...).
n_supplement    participants analysed in the supplement arm.
n_control       participants analysed in the control arm.
effect          the trial's own effect on the SAME scale as the pooled result
                (a mean difference in the same unit, an SMD, or a ratio), as
                printed in the row.
ci_low, ci_high its 95% CI as printed.
mean_supplement, sd_supplement, mean_control, sd_control
                the arm means and SDs for this outcome, when the row prints them
                (an outcome-data table); null otherwise.
weight_percent  the trial's weight in this pooled analysis (%), as printed.
row_quote       the row copied CHARACTER FOR CHARACTER from the text, cell by
                cell, keeping the " | " separators between cells, from the trial
                label to the last number you copied. Code checks that this quote
                is in the text and that every number you copied is in it.
rob_overall     the review's OWN overall risk-of-bias judgement for this trial,
                when the text prints it per trial (a risk-of-bias table, or a
                column in this table): "low", "some_concerns" ("some concerns",
                "unclear", "moderate"), or "high" ("high", "probably high"). null
                when not printed per trial; never judge it yourself.
rob_quote       the text that gives that judgement for this trial, copied
                character for character (the risk-of-bias table row). null when
                rob_overall is null.

Per result, also (whether or not a table is found):
grade_rob       the review's OWN GRADE judgement on RISK OF BIAS for this pooled
                result, when the text prints it (a GRADE / summary-of-findings
                table row for this outcome, or a sentence such as "downgraded one
                level for risk of bias" about this outcome): not_serious ("not
                serious", "no serious", not downgraded for risk of bias), serious
                (downgraded one level), very_serious (two levels). null when the
                text gives no GRADE risk-of-bias judgement for THIS outcome; never
                judge it yourself, never take it from another outcome's row.
grade_rob_quote the words or the table row that print it, copied CHARACTER FOR
                CHARACTER (keep the " | " separators of a row). null when
                grade_rob is null.
value_type      for a mean difference or SMD: whether this pooled result combines
                FINAL values (post-intervention values) or CHANGE from baseline,
                as the review states it for this analysis or for all its analyses
                ("we used change-from-baseline values", "post-intervention means
                were pooled"); mixed when it says it combined both; null when it
                does not say, and for ratios.
value_type_quote the words that state it, copied CHARACTER FOR CHARACTER; null
                when value_type is null.

Return JSON only, matching the schema.
