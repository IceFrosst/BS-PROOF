/* The yellow draft note: above the Grades cards (UPDATES-02 §5) and on How it works (UPDATES-04 §3). */
import type { ReactNode } from "react";

import styles from "./DraftNote.module.css";
import { WarningIcon } from "./icons";

export function DraftNote({ compact = false, children }: { compact?: boolean; children: ReactNode }) {
  return (
    <div role="note" className={styles.note} data-compact={compact || undefined}>
      <WarningIcon />
      <div>{children}</div>
    </div>
  );
}
