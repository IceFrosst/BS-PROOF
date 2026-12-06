/*
 * One grade: one outcome for one population group (docs/ui/UPDATES-02.md §4 "Card contents").
 * A letter or "?" always comes with its effect, 95% CI, trials · people and certainty
 * (display rule 1); "no review" and "not graded" have no tile and never look like a grade
 * (display rule 2). Every card shows its warning strip.
 */
import type { CSSProperties } from "react";

import styles from "./GradeCard.module.css";
import { WarningIcon } from "./icons";
import type { CardView } from "@/lib/ui/grades";
import { useStrings } from "./useLang";

interface Props {
  card: CardView;
  hidden: boolean;
  style: CSSProperties;
  "data-pos": number | "back";
  "data-dragging"?: boolean;
}

export function GradeCard({ card, hidden, style, ...data }: Props) {
  const strings = useStrings();
  const c = strings.card;
  return (
    <article className={styles.card} aria-hidden={hidden || undefined} inert={hidden} style={style} {...data} data-kind={card.kind}>
      <div className={styles.head}>
        <h3 className={styles.outcome} lang="en">
          {card.outcome}
        </h3>
        <span className={styles.group}>{card.group}</span>
      </div>

      {card.kind === "unrated" ? (
        <div className={styles.unrated}>
          <strong className={styles.unratedHeadline}>{card.headline}</strong>
          <span className={styles.unratedSub} lang={card.subFromApi ? "en" : undefined}>
            {card.sub}
          </span>
        </div>
      ) : (
        <>
          <div className={styles.rating}>
            <div className={styles.tile} data-question={card.kind === "question" || undefined} aria-hidden="true">
              {card.tile}
            </div>
            <div className={styles.words}>
              <strong className={styles.headline}>{card.headline}</strong>
              {card.sub && <span className={styles.sub}>{card.sub}</span>}
            </div>
          </div>
          {card.facts && (
            <dl className={styles.facts}>
              <div>
                <dt>{card.facts.effectLabel}</dt>
                <dd>{card.facts.effect}</dd>
              </div>
              <div>
                <dt>{c.ci}</dt>
                <dd>{card.facts.ci}</dd>
              </div>
              <div>
                <dt>{c.trialsPeople}</dt>
                <dd>{card.facts.trialsPeople}</dd>
              </div>
              <div>
                <dt>{c.certainty}</dt>
                <dd>{card.facts.certainty}</dd>
              </div>
            </dl>
          )}
        </>
      )}

      <div role="note" className={styles.strip}>
        <WarningIcon size={16} />
        <div className={styles.stripText}>
          {card.flags.map((text, i) => (
            // After "Draft grade." every flag is the API's text, in English (UPDATES-07 §3).
            <p key={i} lang={i > 0 ? "en" : undefined}>
              {text}
            </p>
          ))}
        </div>
      </div>
      <span className={styles.basis}>{c.basis}</span>
    </article>
  );
}
