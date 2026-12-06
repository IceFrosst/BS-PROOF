"use client";
/*
 * The PC waiting list page (docs/ui/UPDATES-05.md §5, founder 2026-12-06): the first screen on
 * PC. Header (brand; How it works, the theme toggle, Scan a supplement), the hero with the
 * form card, three points, the partner footer. The card has the pop-up's states, without a
 * close button; after joined, already joined and closed its button is Scan a supplement.
 * Until GET /api/waitlist has answered the card is an empty frame (loading was not designed).
 */
import { useEffect, useId, useRef } from "react";

import { PartnerLogo } from "./PartnerLogo";
import type { Theme } from "./MenuDrawer";
import { WaitlistForm } from "./WaitlistForm";
import styles from "./WaitlistPage.module.css";
import { LanguageSwitch } from "./LanguageSwitch";
import { useStrings } from "./useLang";
import { brand } from "@/lib/ui/brand";
import type { WaitlistSource } from "@/lib/ui/waitlist";

interface Props {
  /** null while GET /api/waitlist has not answered. */
  available: boolean | null;
  source: WaitlistSource | undefined;
  onUnavailable: () => void;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onHowItWorks: () => void;
  onScan: () => void;
}

export function WaitlistPage({ available, source, onUnavailable, theme, onTheme, onHowItWorks, onScan }: Props) {
  const strings = useStrings();
  const p = strings.waitlistPage;
  const titleId = useId();
  const main = useRef<HTMLDivElement>(null);
  const dark = theme === "dark";

  // A new screen: start reading at its top.
  useEffect(() => main.current?.focus({ preventScroll: true }), []);

  return (
    <div ref={main} className={styles.page} tabIndex={-1}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <div className={styles.brand}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local SVG; next/image adds nothing */}
            <img src="/favicon.svg" alt="" width={44} height={44} className={styles.logo} />
            <span className={styles.name}>{brand.appName}</span>
          </div>
          <nav aria-label={p.nav} className={styles.nav}>
            <button type="button" className={styles.text} onClick={onHowItWorks}>
              {p.howItWorks}
            </button>
            <LanguageSwitch variant="header" />
            <button type="button" className={styles.outline} onClick={() => onTheme(dark ? "light" : "dark")}>
              {dark ? p.lightTheme : p.darkTheme}
            </button>
            <button type="button" className={styles.lime} onClick={onScan}>
              {p.scan}
            </button>
          </nav>
        </header>

        <main className={styles.hero}>
          <div className={styles.copy}>
            <span className={styles.tag}>{p.earlyAccess}</span>
            <h1 className={styles.headline}>{p.headline}</h1>
            <p className={styles.lead}>{p.lead}</p>
            <p className={styles.note}>{p.note}</p>
          </div>
          <section aria-label={p.card} className={styles.card} aria-busy={available === null || undefined}>
            {available !== null && (
              <WaitlistForm
                available={available}
                source={source}
                onUnavailable={onUnavailable}
                doneLabel={p.scan}
                onDone={onScan}
                titleId={titleId}
              />
            )}
          </section>
        </main>

        <section aria-label={p.about} className={styles.points}>
          {p.points.map((point) => (
            <div key={point.n} className={styles.point}>
              <span className={styles.n}>{point.n}</span>
              <strong className={styles.pointTitle}>{point.title}</strong>
              <span className={styles.pointText}>{point.text}</span>
            </div>
          ))}
        </section>

        <footer className={styles.footer}>
          <PartnerLogo row />
        </footer>
      </div>
    </div>
  );
}
