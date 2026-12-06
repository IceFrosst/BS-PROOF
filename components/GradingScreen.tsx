/*
 * "Grading your supplement…" (docs/ui/UPDATES-02.md §2, §5): a scan-frame icon with a moving
 * line and a bar that fills over 2 s. Shown for at least 2 s, and until the answer arrives
 * (AppShell). Temporary: redesigned when grading itself is faster. No header.
 */
import styles from "./GradingScreen.module.css";
import { useStrings } from "./useLang";

export function GradingScreen() {
  const strings = useStrings();
  return (
    <main className={styles.screen}>
      <div className={styles.frame} aria-hidden="true">
        <span className={styles.corner} data-c="tl" />
        <span className={styles.corner} data-c="tr" />
        <span className={styles.corner} data-c="bl" />
        <span className={styles.corner} data-c="br" />
        <span className={styles.line} />
      </div>
      <p className={styles.status} role="status">
        {strings.grading.status}
      </p>
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.fill} />
      </div>
    </main>
  );
}
