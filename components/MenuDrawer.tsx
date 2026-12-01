"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

import { ChevronRightIcon, CloseIcon } from "./icons";
import styles from "./MenuDrawer.module.css";
import { strings } from "@/lib/ui/strings";

export type Theme = "light" | "dark";

interface Props {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onClose: () => void;
}

/** The left drawer: closes with X, a tap outside, or Escape. */
export function MenuDrawer({ theme, onTheme, onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.layer}>
      <button type="button" className={styles.scrim} aria-label={strings.menu.close} tabIndex={-1} onClick={onClose} />
      <nav aria-label={strings.menu.label} className={styles.drawer}>
        <div className={styles.top}>
          <div className={styles.brand}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local SVG; next/image adds nothing */}
            <img src="/favicon.svg" alt="" width={44} height={44} className={styles.logo} />
            <span className={styles.name}>{strings.appName}</span>
          </div>
          <button ref={closeButton} type="button" className={styles.close} aria-label={strings.menu.close} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        {/* A placeholder: the How it works screen comes in a later checkpoint (UPDATES-01 §7). */}
        <button type="button" className={styles.entry} aria-disabled="true">
          <span>{strings.menu.howItWorks}</span>
          <ChevronRightIcon />
        </button>
        <div className={styles.bottom}>
          <div role="group" aria-label={strings.menu.appearance} className={styles.segmented}>
            <button type="button" aria-pressed={theme === "light"} onClick={() => onTheme("light")}>
              {strings.menu.light}
            </button>
            <button type="button" aria-pressed={theme === "dark"} onClick={() => onTheme("dark")}>
              {strings.menu.dark}
            </button>
          </div>
          <div className={styles.partner}>
            <span>{strings.menu.poweredBy}</span>
            <div className={styles.partnerLogo}>
              <Image src="/lithuaniabio.png" alt={strings.menu.partnerAlt} width={350} height={65} unoptimized />
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
