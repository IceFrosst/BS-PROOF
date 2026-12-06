"use client";
/*
 * How it works (docs/ui/UPDATES-04.md §3): how a grade is made, in the design's words
 * (strings.how, derived from docs/GRADING.md). Opened from the menu; "Scan a supplement"
 * leaves for Scan. Which panels are open is not remembered: matrix and limits start open.
 */
import { useEffect, useRef, useState } from "react";

import { DraftNote } from "./DraftNote";
import styles from "./HowScreen.module.css";
import { Panel } from "./Panel";
import { buttonStyles } from "./StateMessage";
import { CERTAINTY_ROWS, HOW_GRID, SIZE_COLUMNS } from "@/lib/ui/how";
import { useStrings } from "./useLang";
import type { Strings } from "@/lib/ui/strings";

type PanelKey = keyof Strings["how"]["panels"];
const INITIALLY_OPEN: Record<PanelKey, boolean> = { matrix: true, letters: false, cards: false, example: false, limits: true, honest: false };

function TitledList({ items }: { items: ReadonlyArray<{ title: string; body: string }> }) {
  return (
    <>
      {items.map((x) => (
        <div key={x.title} className={styles.item}>
          <strong>{x.title}</strong>
          <span>{x.body}</span>
        </div>
      ))}
    </>
  );
}

function Grid() {
  const strings = useStrings();
  const m = strings.how.matrix;
  return (
    <div role="img" aria-label={m.gridLabel} className={styles.grid} data-grid="">
      <span />
      <span className={styles.sizeHeading}>{m.sizeHeading}</span>
      <span className={styles.certaintyHeading}>{m.certaintyHeading}</span>
      {SIZE_COLUMNS.map((size) => (
        <span key={size} className={styles.colHeading}>
          {m.size[size]}
        </span>
      ))}
      {CERTAINTY_ROWS.map((row) => (
        <div key={row} className={styles.row} data-certainty={row}>
          <span className={styles.rowHeading}>{m.certainty[row]}</span>
          {SIZE_COLUMNS.map((size) => {
            const letter = HOW_GRID[row][size];
            return (
              <div key={size} className={styles.tile} data-size={size} data-question={letter === "?" || undefined}>
                {letter}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function HowScreen({ onDone }: { onDone: () => void }) {
  const strings = useStrings();
  const h = strings.how;
  const [open, setOpen] = useState(INITIALLY_OPEN);
  const main = useRef<HTMLElement>(null);
  const toggle = (k: PanelKey) => () => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const panel = (k: PanelKey) => ({ title: h.panels[k], open: open[k], onToggle: toggle(k), heading: true, bodyClassName: styles.body });

  // A new screen: start reading at its top.
  useEffect(() => main.current?.focus({ preventScroll: true }), []);

  return (
    <main ref={main} className={styles.screen} tabIndex={-1} aria-labelledby="how-title">
      <div className={styles.column}>
        <h1 id="how-title" className={styles.title}>
          {h.title}
        </h1>
        <p className={styles.intro}>{h.intro}</p>
        <DraftNote>
          <strong>{h.draftLead}</strong> {h.draftText}
        </DraftNote>

        <h2 className={styles.h2Steps}>{h.stepsTitle}</h2>
        <ol className={styles.steps}>
          {h.steps.map((s, i) => (
            <li key={s.title}>
              <span className={styles.number} aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className={styles.h2}>{h.detailsTitle}</h2>
        <Panel {...panel("matrix")}>
          <p className={styles.text}>
            {h.matrix.introBefore}
            <strong>{h.matrix.howBig}</strong>
            {h.matrix.introMiddle}
            <strong>{h.matrix.howSure}</strong>
            {h.matrix.introAfter}
          </p>
          <Grid />
          <p className={styles.text}>
            <strong>{h.matrix.bigLead}</strong> {h.matrix.bigText}
          </p>
          <p className={styles.text}>
            <strong>{h.matrix.sureLead}</strong> {h.matrix.sureText}
          </p>
        </Panel>

        <Panel {...panel("letters")}>
          {h.letters.map((l) => (
            <div key={l.letter} className={styles.letterRow}>
              <div className={styles.tile} data-question={l.letter === "?" || undefined} aria-hidden="true">
                {l.letter}
              </div>
              <p>
                <span className="sr-only">{h.letterHidden}</span>
                {l.text}
              </p>
            </div>
          ))}
          <p className={styles.text}>{h.lettersNote}</p>
        </Panel>

        <Panel {...panel("cards")}>
          <TitledList items={h.states} />
        </Panel>

        <Panel {...panel("example")}>
          <p className={styles.text}>
            <strong>{h.example.title}</strong>
          </p>
          <div className={styles.facts}>
            {h.example.rows.map((r) => (
              <div key={r.k}>
                <strong>{r.k}</strong>
                <span>{r.v}</span>
              </div>
            ))}
          </div>
          <div className={styles.equation}>
            <span className={styles.chip}>{h.example.certaintyChip}</span>
            <span aria-hidden="true">×</span>
            <span className={styles.chip}>{h.example.sizeChip}</span>
            <span aria-hidden="true">=</span>
            <div role="img" aria-label={h.example.gradeLabel} className={styles.solid}>
              {h.example.letter}
            </div>
          </div>
          <p className={styles.text}>{h.example.conclusion}</p>
        </Panel>

        <Panel {...panel("limits")}>
          <DraftNote compact>
            <strong>{h.limitsLead}</strong> {h.limitsText}
          </DraftNote>
          <TitledList items={h.limits} />
        </Panel>

        <Panel {...panel("honest")}>
          <TitledList items={h.honest} />
        </Panel>

        <button type="button" className={`${buttonStyles.primary} ${styles.done}`} onClick={onDone}>
          {h.done}
        </button>
      </div>
    </main>
  );
}
