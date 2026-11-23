/* The evidence method v3 grades of a /scan result: a DRAFT (founder 2026-11-23).
 *
 * Every rule here is a display rule; the grades themselves come from the Python export
 * (lib/analyze/grade-v3.ts). Three things this component must never do:
 *  - show a letter without its parts (CLAUDE.md invariant 8): estimate, CI, k, certainty;
 *  - show "no review found" like "tested and found nothing" (an F);
 *  - show a v3 grade without the method flags saying it is a draft. */

import type { EvidenceV3Section, V3Flag, V3Node, V3Record } from "@/lib/analyze/grade-v3";

import { words } from "./format";

const LEVEL_LABEL: Record<string, string> = { high: "High", moderate: "Moderate", low: "Low", very_low: "Very low" };

/* The method flags: always above any v3 grade. */
export function DraftMethodNotice({ flags }: { flags: V3Flag[] }) {
  return (
    <div className="la-alert la-alert-warn sc-grading-notice sc-v3-draft" role="note" aria-label="Draft evidence grades">
      <strong>Draft evidence grades, not yet validated.</strong>
      <ul className="sc-v3-method-flags">
        {flags.map((f) => (
          <li key={f.code} data-level={f.level}>{f.text}</li>
        ))}
      </ul>
    </div>
  );
}

export function nodeLabel(node: V3Node | undefined, id: string): string {
  if (!node) return words(id);
  const parts: string[] = [];
  if (node.sex === "male") parts.push("Men");
  else if (node.sex === "female") parts.push("Women");
  else parts.push("Adults");
  if (node.age) {
    const [lo, hi] = node.age;
    parts.push(hi === null ? `${lo}+ years` : `${lo}–${hi} years`);
  }
  if (node.training === "resistance_training") parts.push("doing resistance training");
  if (node.training === "no_resistance_training") parts.push("not resistance training");
  if (node.nutrient_status === "deficient") parts.push("low vitamin D at baseline");
  if (node.nutrient_status === "replete") parts.push("adequate vitamin D at baseline");
  return parts.join(", ");
}

function num(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined) return "—";
  return (Math.round(x * 10 ** digits) / 10 ** digits).toString();
}

export function effectLine(r: V3Record): string | null {
  if (r.estimate === null || r.ci === null) return null;
  const unit = r.scale?.kind === "ratio" ? "" : r.scale?.unit ? ` ${r.scale.unit}` : "";
  const what = r.scale?.kind === "ratio" ? (r.effect_as_printed?.type ?? "ratio") : r.scale?.kind === "smd" ? "SMD" : "difference";
  return `${what} ${num(r.estimate)}${unit} [${num(r.ci[0])}, ${num(r.ci[1])}]`;
}

/* The badge: a letter, "?" with "at most X", or a plain no-grade word (never a letter). */
export function GradeBadge({ r }: { r: V3Record }) {
  if (r.label === "not_gradable") return <span className="sc-v3-badge is-none" aria-label="No review found">No review</span>;
  if (r.label && !r.certainty) return <span className="sc-v3-badge is-none" aria-label="Not graded">Not graded</span>;
  if (r.status === "incomplete") {
    // "at most ?" would read as a letter: a cautious "?" means too uncertain for one.
    const hint = !r.cautious_letter ? null : r.cautious_letter === "?" ? "may be too uncertain" : `at most ${r.cautious_letter}`;
    return (
      <span className="sc-v3-badge is-incomplete" aria-label={`Incomplete grade${hint ? `, ${hint}` : ""}`}>
        ?{hint ? <small>{hint}</small> : null}
      </span>
    );
  }
  return <span className={`sc-v3-badge is-letter is-${(r.letter ?? "q").toLowerCase()}`} aria-label={`Grade ${r.letter}`}>{r.letter}</span>;
}

function GradeRow({ r, section }: { r: V3Record; section: EvidenceV3Section }) {
  const review = r.index_review ? section.reviews[r.index_review] : undefined;
  const effect = effectLine(r);
  const doi = r.index_review?.startsWith("doi:") ? r.index_review.slice(4) : null;
  const formChange = r.certainty?.changes.find((c) => c[0] === "indirectness: form");
  return (
    <li className="sc-v3-row" data-status={r.status} data-label={r.label ?? ""}>
      <GradeBadge r={r} />
      <div className="sc-v3-row-main">
        <strong>{nodeLabel(section.nodes[r.node], r.node)}</strong>
        {effect ? (
          <span className="sc-v3-parts">
            {effect} · {r.k === null ? "trials not reported" : `${r.k} trial${r.k === 1 ? "" : "s"}`} · {r.n ? `${r.n.toLocaleString("en")} people` : "people not reported"} · certainty{" "}
            {r.certainty?.level ? LEVEL_LABEL[r.certainty.level] ?? r.certainty.level : "not rated"}
          </span>
        ) : null}
        {formChange ? <span className="sc-v3-form">Form: {formChange[2]}</span> : null}
        {r.flags.length ? (
          <ul className="sc-v3-flags">
            {r.flags.map((f) => (
              <li key={f.code} data-level={f.level}>{f.text}</li>
            ))}
          </ul>
        ) : null}
        {review ? (
          <span className="sc-v3-source">
            Source:{" "}
            {doi ? (
              <a href={`https://doi.org/${doi}`} target="_blank" rel="noreferrer">{review.title ?? r.index_review}</a>
            ) : (
              review.title ?? r.index_review
            )}
            {review.search_date ? ` (searched to ${review.search_date})` : ""}
            {r.concordance.length ? ` · ${r.concordance.length} other review${r.concordance.length === 1 ? "" : "s"} compared` : ""}
          </span>
        ) : null}
      </div>
    </li>
  );
}

export function EvidenceV3Card({ section }: { section: EvidenceV3Section }) {
  return (
    <section className="ab-card scan-lab-card sc-v3" aria-label="Evidence grades (draft)">
      <h3>Evidence grades · draft</h3>
      <p className="la-dim">
        Graded for {words(section.form)}. One grade per outcome and group of people; a letter is shown with its
        effect, its number of trials and how certain the evidence is.
      </p>
      {section.outcomes.map((o) => (
        <div key={o.outcome} className="sc-v3-outcome">
          <h4>{words(o.outcome).replace(/^\w/, (c) => c.toUpperCase())}</h4>
          <ul className="sc-v3-rows">
            {o.records.map((r) => (
              <GradeRow key={r.node} r={r} section={section} />
            ))}
          </ul>
        </div>
      ))}
      <p className="la-dim sc-v3-run">Evidence run {section.method.run_id}, rules {section.method.ruleset ?? "—"}.</p>
    </section>
  );
}
