"use client";
/* The floating Waiting List pill on Scan and List (docs/ui/UPDATES-05.md §2): 84 px from the
 * top, centered; the same colors in both themes. A pop-up on phones, the PC page on PC. */
import { PersonPlusIcon } from "./icons";
import styles from "./WaitlistButton.module.css";
import { useStrings } from "./useLang";

export function WaitlistButton({ onOpen }: { onOpen: () => void }) {
  const strings = useStrings();
  return (
    <div className={styles.band}>
      <button type="button" className={styles.pill} onClick={onOpen}>
        <PersonPlusIcon />
        <span>{strings.waitlist.button}</span>
      </button>
    </div>
  );
}
