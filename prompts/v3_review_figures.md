V3 REVIEW FIGURES (evidence method v3, docs/V3.md §12, milestone M4)

You receive the forest plots and risk-of-bias figures of one systematic review
(images, in the order of `figures`, each with its caption) and a list of POOLED
RESULTS already copied from the review's text, each with a `result_id`, the
outcome, the effect type and the pooled estimate with its CI. Copy what the
figures print. You copy; code computes and judges. Copy only what you can read
in an image; null whenever a value is not printed or not legible. Never compute,
estimate from a marker's position, or fill from memory.

results: one entry per result_id you were given.
figure_index    the index (in `figures`) of the forest plot whose TOTAL (pooled)
                row prints this result, else null (then rows is []).
panel           the panel or subgroup heading of that total when the figure has
                several ("(a) Lean body mass", "Vitamin D3", "Subtotal"), else null.
total_estimate, total_ci_low, total_ci_high
                the pooled row's estimate and CI exactly as printed in the image.
                Code matches them with the result; if your total is a subtotal of
                another analysis, the result is not this one.
method_label    the method text printed in the header ("IV, Random, 95% CI",
                "M-H, Fixed"), else null.
rows            one row per trial line pooled in THAT total, top to bottom, in
                the order printed. Copy every line or none: a partial table is
                worse than none. Include a line printed "Not estimable" with
                not_estimable true and its other numbers as printed.

Per row:
trial           the label exactly as printed ("Alves 2013a (Delay Recall)",
                "RECORD 2012", "Candow et al. (2014)").
year            the four-digit year in the label, as a number, else null.
n_supplement, n_control   the totals per arm ("Total" columns, or the number
                after the slash in events/total).
events_supplement, events_control   events per arm (the number before the slash).
mean_supplement, sd_supplement, mean_control, sd_control   arm means and SDs.
effect, ci_low, ci_high   the trial's effect and 95% CI as printed on its line.
weight_percent  its weight (%), as printed.
not_estimable   true when the line says "Not estimable", else false.

rob_*: top-level fields for the review's risk-of-bias figure (a "traffic-light"
plot or table of judgements per trial), if one is among the images, else
rob_figure_index null, rob_has_overall false and rob_trials [].
rob_figure_index its index in `figures`.
rob_tool        rob2, rob1 (the older Cochrane tool: low / unclear / high per
                domain), robust_rct, or other.
rob_has_overall true only when the figure prints an OVERALL judgement per trial
                (an "Overall" column or row).
rob_trials      one entry per trial in the figure, in the printed order. Read
                one trial at a time: follow its own column (or row) across
                every domain before moving to the next trial.
  trial         its label exactly as printed, with any letter after the year:
                "McMorris 2007a" and "McMorris 2007b" are two entries, never
                one label written twice.
  year          the year in the label, as a number, else null.
  overall       the OVERALL judgement printed for it: low, some_concerns
                ("some concerns", "unclear", "moderate", a yellow "-" or "?"),
                or high (red, "X", "high"). The symbol legend in the figure
                tells which is which. null when the figure has no overall
                judgement or this one is not legible: never derive an overall
                from the domains yourself.
  domains       when rob_tool is rob1 and the figure prints no overall: the
                trial's judgement in EVERY domain row or column, in the printed
                order (low: green "+"; unclear: yellow "?"; high: red "-" or
                "X"; the legend tells which), null for a cell not legible.
                Otherwise [].

Return JSON only, matching the schema.
