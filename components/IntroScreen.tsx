/*
 * The app-opening screen (docs/ui/UPDATES-04.md §2): first visit only (lib/ui/intro.ts), at
 * least 2.4 s (AppShell). No header, no menu, no camera request. The animation plays once;
 * with reduced motion everything shows at once.
 */
import type { CSSProperties } from "react";

import styles from "./IntroScreen.module.css";
import { PartnerLogo } from "./PartnerLogo";
import { useStrings } from "./useLang";
import { brand } from "@/lib/ui/brand";

/** "BS" is bold, "Proof" regular; each letter rises 0.07 s after the previous one, from 0.9 s. */
const LETTERS = brand.appName.split("").map((c, i) => ({ c, bold: i < 2, delay: `${(0.9 + i * 0.07).toFixed(2)}s` }));

export function IntroScreen() {
  const strings = useStrings();
  return (
    <main role="status" aria-label={strings.intro.label} className={styles.screen}>
      <div className={styles.center}>
        <div className={styles.mark} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local SVG; next/image adds nothing */}
          <img src="/favicon.svg" alt="" width={112} height={112} className={styles.pop} />
          <div className={styles.sweep} />
        </div>
        <h1 aria-label={brand.appName} className={styles.word}>
          {LETTERS.map((l, i) => (
            <span key={i} aria-hidden="true" className={styles.letter} data-bold={l.bold || undefined} style={{ "--delay": l.delay } as CSSProperties}>
              {l.c}
            </span>
          ))}
        </h1>
      </div>
      <div className={styles.footer}>
        <PartnerLogo />
      </div>
    </main>
  );
}
