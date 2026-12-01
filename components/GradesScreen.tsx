"use client";
/*
 * The Grades screen (docs/ui/UPDATES-02.md §4): about the photo or the selection, the product
 * grade placeholder, then one section per ingredient on the label with its card pile or a
 * "Not graded yet" notice, under the draft banner built from the API's method flags.
 * Everything shown comes from the scan answer, except the photo, which is kept in the browser
 * (the API does not return it).
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { CardPile } from "./CardPile";
import styles from "./GradesScreen.module.css";
import { ChevronDownIcon, WarningIcon } from "./icons";
import type { ScanResponse } from "@/lib/api/contract";
import { aboutView, cardsFor, methodFlags, sectionTitle, typedCaveat } from "@/lib/ui/grades";
import { strings } from "@/lib/ui/strings";

function Panel({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <section className={styles.panel}>
      <button type="button" className={styles.panelHead} aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span>{title}</span>
        <span className={styles.chevron} data-open={open}>
          <ChevronDownIcon />
        </span>
      </button>
      <div id={id} className={styles.panelBody} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

interface Props {
  result: ScanResponse;
  /** An object URL of the photo that was sent; null for a typed scan. */
  photoUrl: string | null;
  onAgain: () => void;
}

export function GradesScreen({ result, photoUrl, onAgain }: Props) {
  const g = strings.grades;
  const [aboutOpen, setAboutOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(true);
  const main = useRef<HTMLElement>(null);

  // A new screen: start reading at its top.
  useEffect(() => main.current?.focus({ preventScroll: true }), []);

  const about = aboutView(result);
  const ingredients = result.ingredients ?? [];
  const flags = methodFlags(ingredients);
  const typed = typedCaveat(result);
  const [lead, ...rest] = flags;

  return (
    <main ref={main} className={styles.screen} tabIndex={-1} aria-label={g.label}>
      <div className={styles.column}>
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
          <div role="note" className={styles.banner}>
            <WarningIcon />
            <div>
              {lead && <strong>{lead.text}</strong>} {rest.map((f) => f.text).join(" ")} {typed}
            </div>
          </div>
        )}

        {ingredients.map((ingredient, i) => {
          const title = sectionTitle(ingredient);
          const cards = ingredient.status === "graded_draft" ? cardsFor(ingredient) : [];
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
      </div>
    </main>
  );
}
