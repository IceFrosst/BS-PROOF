"use client";
/*
 * Google's own "Sign in with Google" button and the status area above it (docs/ui/UPDATES-06.md
 * §2; founder 2026-12-06). Used by the sign-in sheet, the signed-out account menu and History's
 * signed-out view.
 *
 * - The button is Google's (Identity Services), never a drawing of it: pill, large (40 px; its
 *   largest, in a 44 px row, founder-approved), "Sign in with Google", `outline` in light and
 *   `filled_black` in dark, as wide as its row up to Google's 400 px. Redrawn when the theme, the
 *   width or the language changes. The script loads only when this mounts.
 * - States: ready, waiting ("Waiting for Google…" replaces the button), cancelled and session
 *   ended (neutral notes), failed and no connection (yellow alerts). Never raw error text.
 * - CANCELLED: Google says nothing when its window is closed. After the button is pressed the
 *   page loses focus to Google's window; when it has focus again for 1 s with no answer, the
 *   attempt counts as cancelled (founder-approved). Two minutes without an answer: the same.
 */
import { useEffect, useRef, useState } from "react";

import { InfoIcon, WarningIcon } from "./icons";
import styles from "./SignIn.module.css";
import { googleClientId, signInWithGoogle } from "@/lib/auth/browser";
import { gisWidth, loadGis, newNonce } from "@/lib/auth/google";
import { useLang, useStrings } from "./useLang";

export type SignInPhase = "ready" | "waiting" | "cancelled" | "failed" | "offline";

const REGAIN_MS = 1000;
const GIVE_UP_MS = 120_000;
const POLL_MS = 250;

const offlineNow = () => typeof navigator !== "undefined" && !navigator.onLine;

interface ButtonProps {
  theme: "light" | "dark";
  hidden: boolean;
  onPress: () => void;
  onCredential: (credential: string, nonce: string) => void;
  onUnavailable: () => void;
}

function GoogleButton({ theme, hidden, onPress, onCredential, onUnavailable }: ButtonProps) {
  const slot = useRef<HTMLDivElement>(null);
  // Google writes its own button text in the chosen language (UPDATES-07 §3); never reworded here.
  const lang = useLang();
  const handlers = useRef({ onPress, onCredential, onUnavailable });
  useEffect(() => {
    handlers.current = { onPress, onCredential, onUnavailable };
  });
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const measure = () => setWidth(gisWidth(el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = slot.current;
    const clientId = googleClientId();
    if (!el || !width || !clientId) return;
    let live = true;
    void (async () => {
      try {
        const [gis, nonce] = await Promise.all([loadGis(), newNonce()]);
        if (!live) return;
        gis.initialize({
          client_id: clientId,
          nonce: nonce.hashed,
          auto_select: false,
          cancel_on_tap_outside: true,
          itp_support: true,
          callback: (response) => {
            if (response.credential) handlers.current.onCredential(response.credential, nonce.raw);
          },
        });
        el.replaceChildren();
        gis.renderButton(el, {
          type: "standard",
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          text: "signin_with",
          shape: "pill",
          logo_alignment: "left",
          width,
          locale: lang,
          click_listener: () => handlers.current.onPress(),
        });
      } catch {
        if (live) handlers.current.onUnavailable();
      }
    })();
    return () => {
      live = false;
    };
  }, [theme, width, lang]);

  return <div ref={slot} className={styles.google} hidden={hidden} data-testid="google-button" />;
}

interface Props {
  theme: "light" | "dark";
  /** The last session ended without the person signing out: say so until they sign in. */
  ended: boolean;
  onSignedIn: () => void;
}

/** The status area and Google's button. */
export function SignInBlock({ theme, ended, onSignedIn }: Props) {
  const strings = useStrings();
  const [phase, setPhase] = useState<SignInPhase>("ready");
  const attempt = useRef(0);
  const watcher = useRef<number | undefined>(undefined);
  const gotCredential = useRef(false);
  const signedIn = useRef(onSignedIn);
  useEffect(() => {
    signedIn.current = onSignedIn;
  });

  useEffect(() => () => window.clearInterval(watcher.current), []);

  function stopWatching() {
    window.clearInterval(watcher.current);
    watcher.current = undefined;
  }

  /** Pressed: wait for Google; watch for its window closing with no answer. */
  function onPress() {
    const mine = ++attempt.current;
    gotCredential.current = false;
    setPhase("waiting");
    stopWatching();
    const started = Date.now();
    let left = false;
    let backSince: number | null = null;
    watcher.current = window.setInterval(() => {
      if (attempt.current !== mine || gotCredential.current) return stopWatching();
      const here = document.hasFocus() && document.visibilityState === "visible";
      if (!here) {
        left = true;
        backSince = null;
      } else if (left) {
        backSince ??= Date.now();
      }
      const regained = backSince !== null && Date.now() - backSince >= REGAIN_MS;
      if (regained || Date.now() - started >= GIVE_UP_MS) {
        stopWatching();
        setPhase("cancelled");
      }
    }, POLL_MS);
  }

  async function onCredential(credential: string, nonce: string) {
    const mine = ++attempt.current;
    gotCredential.current = true;
    stopWatching();
    setPhase("waiting");
    const result = await signInWithGoogle(credential, nonce);
    if (attempt.current !== mine) return;
    if (result === "ok") {
      setPhase("ready");
      signedIn.current();
    } else {
      setPhase(result);
    }
  }

  function onUnavailable() {
    setPhase(offlineNow() ? "offline" : "failed");
  }

  const s = strings.signIn;
  const note = phase === "cancelled" ? s.cancelled : ended && phase !== "failed" && phase !== "offline" && phase !== "waiting" ? s.ended : null;
  const alert = phase === "failed" ? s.failed : phase === "offline" ? s.offline : null;

  return (
    <>
      {note && (
        <div role="status" className={styles.note}>
          <InfoIcon />
          <span>{note}</span>
        </div>
      )}
      {alert && (
        <div role="alert" className={styles.alert}>
          <WarningIcon size={22} />
          <span>{alert}</span>
        </div>
      )}
      {phase === "waiting" && (
        <div role="status" aria-live="polite" className={styles.waiting}>
          <span className={styles.spinner} aria-hidden="true" />
          {s.waiting}
        </div>
      )}
      <GoogleButton theme={theme} hidden={phase === "waiting"} onPress={onPress} onCredential={(c, n) => void onCredential(c, n)} onUnavailable={onUnavailable} />
    </>
  );
}

/** "We store your Google account's email…" (UPDATES-06 §7). */
export function DataNote() {
  const strings = useStrings();
  return <p className={styles.small}>{strings.signIn.data}</p>;
}
