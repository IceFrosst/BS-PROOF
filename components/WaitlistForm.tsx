"use client";
/*
 * The waiting list form and its states (docs/ui/UPDATES-05.md §3, §5), shared by the phone
 * pop-up (WaitlistDialog) and the PC page's card (WaitlistPage). Which API answer gives which
 * state: lib/ui/waitlist.ts.
 *
 *   form -> sending -> joined | already                 success: title, check, text, one button
 *                   -> invalid | failed | offline       the form again, a yellow alert, the address kept
 *                   -> unavailable                      closed: title, text, one button
 *
 * The address is never logged. The invalid-address text is the API's own.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { CheckIcon, CloseIcon, WarningIcon } from "./icons";
import buttons from "./StateMessage.module.css";
import styles from "./WaitlistForm.module.css";
import { useStrings } from "./useLang";
import { JOIN_TIMEOUT_MS, joinBody, readJoinAnswer, type WaitlistAnswer, type WaitlistSource } from "@/lib/ui/waitlist";

type Phase = "form" | "sending" | "invalid" | "failed" | "offline" | "joined" | "already" | "unavailable";

interface Props {
  /** False: the list is closed, so only the closed state shows. */
  available: boolean;
  source: WaitlistSource | undefined;
  /** The join answered "unavailable": hide every Waiting List button. */
  onUnavailable: () => void;
  /** The success and closed states' button: Done (pop-up) or Scan a supplement (PC page). */
  doneLabel: string;
  onDone: () => void;
  /** The pop-up's X; the PC card has none. */
  onClose?: () => void;
  titleId: string;
}

export function WaitlistForm({ available, source, onUnavailable, doneLabel, onDone, onClose, titleId }: Props) {
  const strings = useStrings();
  const w = strings.waitlist;
  const [phase, setPhase] = useState<Phase>("form");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const sending = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const inputId = useId();
  const alertId = useId();

  const closed = !available || phase === "unavailable";
  const success = phase === "joined" || phase === "already";
  const alert = phase === "invalid" ? message : phase === "failed" ? w.failed : phase === "offline" ? w.offline : null;

  // After an answer the focus would be lost with the disabled field or the removed form:
  // back to the field after a problem, to the title on a new state.
  useEffect(() => {
    if (phase === "invalid" || phase === "failed" || phase === "offline") field.current?.focus();
    else if (phase === "joined" || phase === "already" || phase === "unavailable") title.current?.focus();
  }, [phase]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setPhase("sending");

    const controller = new AbortController();
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, JOIN_TIMEOUT_MS);
    let answer: WaitlistAnswer;
    try {
      const res = await fetch("/api/waitlist/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(joinBody(email, source)),
        cache: "no-store",
        signal: controller.signal,
      });
      answer = { http: res.status, body: await res.json().catch(() => null) };
    } catch {
      answer = timedOut ? "timeout" : "no_answer";
    } finally {
      window.clearTimeout(timer);
    }
    sending.current = false;

    const outcome = readJoinAnswer(answer);
    if (outcome.state === "unavailable") onUnavailable();
    if (outcome.state === "invalid") setMessage(outcome.message);
    setPhase(outcome.state);
  }

  function onType(value: string) {
    setEmail(value);
    // Typing clears the alert (UPDATES-05 §3).
    if (phase === "invalid" || phase === "failed" || phase === "offline") setPhase("form");
  }

  const heading = closed ? w.closedTitle : phase === "joined" ? w.joinedTitle : phase === "already" ? w.alreadyTitle : w.title;

  return (
    <>
      <div className={styles.top}>
        <h2 id={titleId} ref={title} tabIndex={-1} className={styles.title}>
          {heading}
        </h2>
        {onClose && (
          <button type="button" className={styles.close} aria-label={w.close} onClick={onClose}>
            <CloseIcon />
          </button>
        )}
      </div>

      {closed || success ? (
        <>
          {success && (
            <div className={styles.check} aria-hidden="true">
              <CheckIcon />
            </div>
          )}
          <p className={styles.doneText}>{closed ? w.closedText : phase === "joined" ? w.joinedText : w.alreadyText}</p>
          <button type="button" className={buttons.primary} onClick={onDone}>
            {doneLabel}
          </button>
        </>
      ) : (
        <>
          <p className={styles.text}>{w.text}</p>
          {/* noValidate: the API's message is shown, never the browser's bubble. */}
          <form noValidate className={styles.form} onSubmit={(e) => void submit(e)}>
            <label htmlFor={inputId} className={styles.label}>
              {w.emailLabel}
            </label>
            <input
              ref={field}
              id={inputId}
              name="email"
              type="text"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={w.placeholder}
              value={email}
              onChange={(e) => onType(e.target.value)}
              disabled={phase === "sending"}
              aria-invalid={phase === "invalid" || undefined}
              aria-describedby={alert ? alertId : undefined}
              className={styles.field}
            />
            {alert && (
              <div id={alertId} role="alert" className={styles.alert}>
                <WarningIcon size={22} />
                {/* The invalid-address message is the API's, in English (UPDATES-07 §3). */}
                <span lang={phase === "invalid" ? "en" : undefined}>{alert}</span>
              </div>
            )}
            <button type="submit" className={`${buttons.primary} ${styles.submit}`} disabled={phase === "sending"}>
              {phase === "sending" ? w.joining : w.join}
            </button>
          </form>
          <p className={styles.small}>{w.smallPrint}</p>
        </>
      )}
    </>
  );
}
