"use client";
/*
 * A collapsible panel, shared by Grades (UPDATES-02 §4) and How it works (UPDATES-04 §3).
 * With `heading`, the toggle sits inside an <h2>, as the How it works design has it.
 */
import { useId, type ReactNode } from "react";

import { ChevronDownIcon } from "./icons";
import styles from "./Panel.module.css";

interface Props {
  title: string;
  open: boolean;
  onToggle: () => void;
  heading?: boolean;
  bodyClassName?: string;
  children: ReactNode;
}

export function Panel({ title, open, onToggle, heading = false, bodyClassName, children }: Props) {
  const id = useId();
  const toggle = (
    <button type="button" className={styles.head} aria-expanded={open} aria-controls={id} onClick={onToggle}>
      <span>{title}</span>
      <span className={styles.chevron} data-open={open}>
        <ChevronDownIcon />
      </span>
    </button>
  );
  return (
    <section className={styles.panel}>
      {heading ? <h2 className={styles.heading}>{toggle}</h2> : toggle}
      <div id={id} className={bodyClassName ? `${styles.body} ${bodyClassName}` : styles.body} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
