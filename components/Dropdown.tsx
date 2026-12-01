"use client";
import { useId } from "react";

import styles from "./Dropdown.module.css";
import { ChevronDownIcon } from "./icons";

export interface Option {
  id: string;
  label: string;
}

interface Props {
  label: string;
  placeholder: string;
  optionsLabel: string;
  options: readonly Option[];
  value: string | null;
  open: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onPick: (id: string) => void;
}

/** The design's custom select: a field button and an inline panel of 48 px options. */
export function Dropdown({ label, placeholder, optionsLabel, options, value, open, disabled, onToggle, onPick }: Props) {
  const id = useId();
  const chosen = options.find((o) => o.id === value);
  const expanded = open && !disabled;
  return (
    <div className={styles.field}>
      <span id={`${id}-label`} className={styles.label}>
        {label}
      </span>
      <button
        type="button"
        className={styles.trigger}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-panel` : undefined}
        data-open={expanded}
        data-chosen={!!chosen}
        disabled={disabled}
        onClick={onToggle}
      >
        <span id={`${id}-value`}>{chosen ? chosen.label : placeholder}</span>
        <ChevronDownIcon />
      </button>
      {expanded && (
        <div id={`${id}-panel`} role="group" aria-label={optionsLabel} className={styles.panel}>
          {options.map((o) => (
            <button key={o.id} type="button" className={styles.option} aria-pressed={o.id === value} onClick={() => onPick(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
