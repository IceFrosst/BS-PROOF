"use client";
/*
 * The waiting list pop-up on phones (docs/ui/UPDATES-05.md §3, founder 2026-12-06):
 * - a modal dialog labelled by its title; the app behind it is inert (AppShell);
 * - focus goes to the title when it opens (focusing the field would raise the keyboard over
 *   the Join button on small phones), Tab and Shift+Tab stay inside, and focus returns to the
 *   button that opened it (AppShell);
 * - Escape, the X and a tap on the dim layer close it. The dim layer is a button for taps only:
 *   hidden from screen readers and skipped by Tab, so the X is the one close button announced;
 * - it mounts fresh each time, so reopening starts from an empty form. A join still in flight
 *   when it closes finishes; an "unavailable" answer still hides the buttons.
 */
import { useEffect, useId, useRef, type KeyboardEvent } from "react";

import styles from "./WaitlistDialog.module.css";
import { WaitlistForm } from "./WaitlistForm";
import { useStrings } from "./useLang";
import type { WaitlistSource } from "@/lib/ui/waitlist";

interface Props {
  available: boolean;
  source: WaitlistSource | undefined;
  onUnavailable: () => void;
  onClose: () => void;
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export function WaitlistDialog({ available, source, onUnavailable, onClose }: Props) {
  const strings = useStrings();
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("h2")?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /** Keep Tab inside the dialog. */
  function trap(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Tab" || !dialog.current) return;
    const items = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const inside = items.includes(active as HTMLElement);
    if (e.shiftKey && (active === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={styles.layer}>
      <button type="button" className={styles.dim} aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className={styles.dialog} onKeyDown={trap}>
        <WaitlistForm
          available={available}
          source={source}
          onUnavailable={onUnavailable}
          doneLabel={strings.waitlist.done}
          onDone={onClose}
          onClose={onClose}
          titleId={titleId}
        />
      </div>
    </div>
  );
}
