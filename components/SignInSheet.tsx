"use client";
/*
 * The sign-in prompt (docs/ui/UPDATES-06.md §2): a bottom sheet opened by the shutter or the
 * gallery button while signed out (nothing is captured yet), or when the session ended during a
 * photo scan (the photo is kept by AppShell and sent once signed in). A modal dialog labelled by
 * its title; the dim layer, the X and Escape close it; focus returns to the pressed button.
 */
import { useId, useRef } from "react";

import { CloseIcon } from "./icons";
import { DataNote, SignInBlock } from "./SignIn";
import styles from "./SignInSheet.module.css";
import { useOverlay } from "./useOverlay";
import { useStrings } from "./useLang";

interface Props {
  theme: "light" | "dark";
  ended: boolean;
  onClose: () => void;
  onList: () => void;
  onSignedIn: () => void;
  /** Where focus goes when the pressed button is gone. */
  fallback: () => HTMLElement | null;
}

export function SignInSheet({ theme, ended, onClose, onList, onSignedIn, fallback }: Props) {
  const strings = useStrings();
  const sheet = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const trap = useOverlay(sheet, { initial: title, onEscape: onClose, fallback });
  const s = strings.signIn;

  return (
    <div className={styles.layer}>
      <button type="button" className={styles.dim} aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div ref={sheet} role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.sheet} onKeyDown={trap}>
        <div className={styles.top}>
          <h2 ref={title} id={titleId} className={styles.title} tabIndex={-1}>
            {s.title}
          </h2>
          <button type="button" className={styles.close} aria-label={s.close} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <p className={styles.body}>{s.body}</p>
        <SignInBlock theme={theme} ended={ended} onSignedIn={onSignedIn} />
        <button type="button" className={styles.secondary} onClick={onList}>
          {s.toList}
        </button>
        <DataNote />
      </div>
    </div>
  );
}
