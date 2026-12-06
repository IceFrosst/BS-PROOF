"use client";
/*
 * The Grades screen (docs/ui/UPDATES-02.md §4): about the photo or the selection, the product
 * grade placeholder, then one section per ingredient on the label with its card pile or a
 * "Not graded yet" notice, under the draft banner built from the API's method flags.
 * Everything shown comes from the scan answer, except the photo, which is kept in the browser
 * (the API does not return it).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { CardPile } from "./CardPile";
import { DraftNote } from "./DraftNote";
import styles from "./GradesScreen.module.css";
import buttons from "./StateMessage.module.css";
import { Panel } from "./Panel";
import { InfoIcon, WarningIcon } from "./icons";
import type { ScanResponse } from "@/lib/api/contract";
import { aboutView, cardsFor, methodFlags, sectionTitle, typedCaveat } from "@/lib/ui/grades";
import { useStrings } from "./useLang";

interface Props {
  result: ScanResponse;
  /** An object URL of the photo that was sent; null for a typed scan. */
  photoUrl: string | null;
  onAgain: () => void;
  /** The Waiting List button (UPDATES-05 §4); absent while the list is unavailable. */
  onWaitlist?: () => void;
  /** Above everything: a past scan's back button and "From your history" card (UPDATES-06 §5). */
  top?: ReactNode;
  /** Below the buttons: a past scan's "Delete this scan". */
  bottom?: ReactNode;
  /** "This scan isn't in your History" (UPDATES-06 §6): lib/ui/history.ts showNotSaved. */
  notSaved?: boolean;
}

export function GradesScreen({ result, photoUrl, onAgain, onWaitlist, top, bottom, notSaved }: Props) {
  const strings = useStrings();
  const g = strings.grades;
  const [aboutOpen, setAboutOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(true);
  const main = useRef<HTMLElement>(null);

  // A new screen: start reading at its top.
  useEffect(() => main.current?.focus({ preventScroll: true }), []);

  const about = aboutView(result, strings);
  const ingredients = result.ingredients ?? [];
  const flags = methodFlags(ingredients);
  const typed = typedCaveat(result);
  const [lead, ...rest] = flags;

  return (
    <main ref={main} className={styles.screen} tabIndex={-1} aria-label={g.label}>
      <div className={styles.column}>
        {top}
        {notSaved && (
          <div role="note" className={styles.notSaved}>
            <InfoIcon />
            <span>{strings.past.notSaved}</span>
          </div>
        )}
        <Panel title={about.title} open={aboutOpen} onToggle={() => setAboutOpen(!aboutOpen)}>
          {about.photo && photoUrl && (
            // An object URL of the photo just taken: nothing for next/image to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.photo} src={photoUrl} alt={g.photoAlt} />
          )}
          <span className={styles.badge}>{about.badge}</span>
          <dl className={styles.rows}>
            {about.rows.map((r) => (
              <div key={r.k}>
                <dt>{r.k}</dt>
                <dd>{r.v}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.note}>{about.note}</p>
        </Panel>

        <Panel title={g.productTitle} open={productOpen} onToggle={() => setProductOpen(!productOpen)}>
          <p className={styles.productText}>{g.productText}</p>
        </Panel>

        <h1 className={styles.h1}>{g.ingredients}</h1>
        {(lead || typed) && (
          <DraftNote>
            {/* The API's method flags and caveat: English whatever the interface language (UPDATES-07 §3). */}
            <span lang="en">
              {lead && <strong>{lead.text}</strong>} {rest.map((f) => f.text).join(" ")} {typed}
            </span>
          </DraftNote>
        )}

        {ingredients.map((ingredient, i) => {
          const title = sectionTitle(ingredient);
          const cards = ingredient.status === "graded_draft" ? cardsFor(ingredient, strings) : [];
          return (
            <section key={`${i}|${title}`} className={styles.ingredient} aria-labelledby={`ingredient-${i}`}>
              <h2 id={`ingredient-${i}`} className={styles.h2}>
                {title}
              </h2>
              {cards.length ? (
                <CardPile title={title} cards={cards} />
              ) : (
                <div role="note" className={styles.notGraded}>
                  <WarningIcon />
                  <div>
                    <strong>{g.notGradedTitle}</strong>
                    <span>{g.notGradedText}</span>
                  </div>
                </div>
              )}
            </section>
          );
        })}

        <button type="button" className={styles.again} onClick={onAgain}>
          {g.again}
        </button>
        {onWaitlist && (
          <button type="button" className={`${buttons.secondary} ${styles.waitlist}`} onClick={onWaitlist}>
            {strings.waitlist.button}
          </button>
        )}
        {bottom}
      </div>
    </main>
  );
}
