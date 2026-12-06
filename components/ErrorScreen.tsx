"use client";
/*
 * The six error screens (docs/ui/UPDATES-03.md §3): one layout, the text from
 * strings.errors, the buttons from ERROR_BUTTONS (lib/ui/scan-answer.ts); AppShell runs them. No red: these are not scary.
 */
import { useEffect, useRef, type ReactNode } from "react";

import styles from "./ErrorScreen.module.css";
import { FileXIcon, TriangleAlertIcon, WifiOffIcon } from "./icons";
import { buttonStyles, StateMessage } from "./StateMessage";
import { ERROR_BUTTONS, type ErrorAction, type ErrorKind } from "@/lib/ui/scan-answer";
import { useStrings } from "./useLang";

const ICONS: Record<ErrorKind, ReactNode> = {
  notALabel: <FileXIcon />,
  unreadable: <FileXIcon />,
  rejected: <FileXIcon />,
  paused: <TriangleAlertIcon />,
  offline: <WifiOffIcon />,
  generic: <TriangleAlertIcon />,
};

interface Props {
  kind: ErrorKind;
  onAction: (action: ErrorAction) => void;
}

export function ErrorScreen({ kind, onAction }: Props) {
  const strings = useStrings();
  const { primary, secondary } = ERROR_BUTTONS[kind];
  const text: { title: string; body: string; tips?: readonly string[] } = strings.errors[kind];
  const main = useRef<HTMLElement>(null);
  // A screen reader hears the new screen; the keyboard starts on it.
  useEffect(() => main.current?.focus(), [kind]);

  return (
    <main ref={main} className={styles.screen} tabIndex={-1} aria-labelledby="error-title" data-error={kind}>
      <div className={styles.middle}>
        <StateMessage icon={ICONS[kind]} title={text.title} body={text.body} tips={text.tips} size="large" titleId="error-title" />
      </div>
      <div className={styles.actions}>
        <button type="button" className={buttonStyles.primary} onClick={() => onAction(primary.action)}>
          {strings.errors[primary.label]}
        </button>
        {secondary && (
          <button type="button" className={buttonStyles.secondary} onClick={() => onAction(secondary.action)}>
            {strings.errors[secondary.label]}
          </button>
        )}
      </div>
    </main>
  );
}
