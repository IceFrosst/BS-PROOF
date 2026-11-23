import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Methodology" };

/* Evidence grades are an evidence method v3 DRAFT (founder 2026-11-23): this page
 * says how a grade is made and why every grade carries warnings. The method is
 * docs/V3.md (v3) -- v2, docs/METHOD.md, is kept for comparison only. */
export default function MethodologyPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <div className="shell article-hero">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Methodology</span></nav>
        <p className="eyebrow">Reader’s guide</p>
        <h1>How we grade<br /><em>the evidence.</em></h1>
        <p className="article-lede">Our grades are a draft. They are shown with warnings while the method is still being validated.</p>
      </div>

      <div className="shell">
        <article className="methodology-article">
          <section>
            <h2>The method</h2>
            <p>
              We start from the best published systematic reviews, the way an expert would, and grade each outcome a
              supplement claims to help, for each group of people separately (for example, women who do resistance
              training, or older adults with low vitamin D). For each one we:
            </p>
            <ol>
              <li>find the systematic reviews of randomised trials on that question, and check each review’s quality;</li>
              <li>pick the most direct, most recent good review, and copy its result, checking every number against the sentence it came from;</li>
              <li>look for trials published after that review, and say whether they are included;</li>
              <li>rate how sure the result is (GRADE: risk of bias, consistency, precision, and how well the evidence matches your product’s form);</li>
              <li>give a letter, A to F, that combines how big the benefit is with how sure we are, always shown with those parts.</li>
            </ol>
            <p>Two different AI models read every paper; a number counts only when both read it the same way. Every judgement after that is fixed, published arithmetic.</p>
          </section>
          <section>
            <h2>Why every grade carries warnings</h2>
            <p>
              The method has not yet passed its final test: grading ingredients it was not built on, blind, and checking
              the result. Until it does, every grade says it is a draft, and each grade lists what it could not check.
            </p>
            <ul>
              <li><strong>“?” with “at most X”</strong>: part of the rating could not be assessed (for example, the risk of bias of the trials). Counting every missing part against it, the grade would be at most X.</li>
              <li><strong>No review</strong>: no usable systematic review exists for that group. This is not the same as “does not work”.</li>
              <li><strong>Not assessed yet</strong>: your product’s dose is not compared with the trials’ doses, and safety is not part of these grades.</li>
              <li><strong>Other reviews disagree</strong>: another review’s result does not overlap ours; why is not yet explained.</li>
            </ul>
            <div className="method-example">
              <strong>What “unverified” means.</strong> Sections with that badge are what a language model recalls from
              its training. They are shown for orientation only and never become a grade.
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
