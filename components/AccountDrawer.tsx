"use client";
/*
 * The account menu (docs/ui/UPDATES-06.md §3): a drawer from the right, opened by the profile
 * button. Signed out: a short text, Google's button with its status area, and what we store;
 * nothing else. Signed in: the account row, History, Settings and, at the bottom, Log out.
 * History and Settings slide over the drawer with a back arrow; they are part of it (the dim
 * layer, Escape and the X still close the whole drawer). History stays shown when the session
 * ends inside it (its own signed-out view), as in the design.
 */
import { useEffect, useRef, useState } from "react";

import styles from "./AccountDrawer.module.css";
import { HistoryPanel, type HistoryCache } from "./HistoryPanel";
import { BackIcon, ChevronRightIcon, CloseIcon, ProfileIcon } from "./icons";
import { DataNote, SignInBlock } from "./SignIn";
import { useOverlay } from "./useOverlay";
import type { HistoryDetail, HistoryItem } from "@/lib/api/contract";
import { logOut, type AuthState } from "@/lib/auth/browser";
import { initialOf } from "@/lib/ui/account";
import { useStrings } from "./useLang";

export type AccountPanel = "none" | "history" | "settings";

interface Props {
  theme: "light" | "dark";
  auth: AuthState;
  panel: AccountPanel;
  onPanel: (panel: AccountPanel) => void;
  historyCache: HistoryCache | null;
  onHistoryCache: (cache: HistoryCache | null) => void;
  toast: boolean;
  onToastDone: () => void;
  onClose: () => void;
  onOpenPast: (item: HistoryItem, detail: HistoryDetail) => void;
  onScan: () => void;
  onLoggedOut: () => void;
  fallback: () => HTMLElement | null;
  restore: () => boolean;
}

export function AccountDrawer(props: Props) {
  const strings = useStrings();
  const { theme, auth, panel, onPanel, onClose } = props;
  const a = strings.account;
  const nav = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const historyEntry = useRef<HTMLButtonElement>(null);
  const settingsEntry = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const cameBackFrom = useRef<AccountPanel>("none");

  // Opened straight on a panel (back from a past scan): its back arrow takes the focus.
  const trap = useOverlay(nav, { initial: panel === "none" ? title : back, onEscape: onClose, fallback: props.fallback, restore: props.restore });

  // Panels: focus to the back arrow; back to the drawer: focus to the entry that opened it.
  const shown = useRef(panel);
  useEffect(() => {
    if (shown.current === panel) return;
    // No scroll: the panel is still sliding in, and scrolling the drawer to it makes it jump sideways.
    if (panel !== "none") back.current?.focus({ preventScroll: true });
    else {
      const entry = (cameBackFrom.current === "settings" ? settingsEntry : historyEntry).current;
      (entry ?? title.current)?.focus();
    }
    shown.current = panel;
  }, [panel]);

  function goBack() {
    cameBackFrom.current = panel;
    onPanel("none");
  }

  async function onLogOut() {
    setLeaving(true);
    await logOut();
    props.onLoggedOut();
  }

  const signedIn = auth.status === "signed_in";
  const email = signedIn ? auth.email : null;
  const initial = initialOf(email);
  const ended = auth.status === "signed_out" && auth.ended;

  return (
    <div className={styles.layer}>
      <button type="button" className={styles.dim} aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <nav ref={nav} aria-label={a.label} className={styles.drawer} onKeyDown={trap}>
        <div className={styles.top}>
          <h2 ref={title} className={styles.title} tabIndex={-1}>
            {a.title}
          </h2>
          <button type="button" className={styles.close} aria-label={a.close} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {!signedIn && (
          <>
            <p className={styles.body}>{a.signedOutBody}</p>
            {/* Not while a panel covers the drawer: one Google button at a time. */}
            {panel === "none" && <SignInBlock theme={theme} ended={ended} onSignedIn={() => undefined} />}
            <DataNote />
          </>
        )}

        {signedIn && (
          <>
            <div className={styles.who}>
              <div className={styles.avatar} aria-hidden="true">
                {initial ?? <ProfileIcon />}
              </div>
              <div className={styles.whoText}>
                <span className={styles.whoLabel}>{a.signedInAs}</span>
                <span className={styles.email}>{email}</span>
              </div>
            </div>
            <div className={styles.entries}>
              <button ref={historyEntry} type="button" className={styles.entry} onClick={() => onPanel("history")}>
                <span>{a.history}</span>
                <ChevronRightIcon />
              </button>
              <button ref={settingsEntry} type="button" className={styles.entry} onClick={() => onPanel("settings")}>
                <span>{a.settings}</span>
                <ChevronRightIcon />
              </button>
            </div>
            <button type="button" className={styles.logOut} disabled={leaving} onClick={() => void onLogOut()}>
              {leaving ? a.signingOut : a.logOut}
            </button>
          </>
        )}

        {panel === "history" && (signedIn || auth.status === "signed_out") && (
          <HistoryPanel
            theme={theme}
            cache={props.historyCache}
            onCache={props.onHistoryCache}
            toast={props.toast}
            onToastDone={props.onToastDone}
            onOpen={props.onOpenPast}
            onScan={props.onScan}
            backRef={back}
            onBack={goBack}
          />
        )}

        {panel === "settings" && signedIn && (
          <div role="region" aria-label={a.settings} className={styles.panel}>
            <div className={styles.panelTop}>
              <button ref={back} type="button" className={styles.back} aria-label={a.back} onClick={goBack}>
                <BackIcon />
              </button>
              <h2 className={styles.panelTitle}>{a.settings}</h2>
            </div>
          </div>
        )}
      </nav>
    </div>
  );
}
