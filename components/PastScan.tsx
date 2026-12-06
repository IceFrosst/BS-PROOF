"use client";
/*
 * A past scan (docs/ui/UPDATES-06.md §5; founder 2026-12-06): the Grades screen as it was saved
 * (GET /api/history/<id>: the stored answer, never re-run, so its grades are that day's), with a
 * History back button and the "From your history" card on top and "Delete this scan" at the
 * bottom. Deleting asks first (DeleteDialog).
 */
import { useId, useRef, useState } from "react";

import buttons from "./StateMessage.module.css";
import styles from "./PastScan.module.css";
import { BackIcon, TrashIcon, WarningIcon } from "./icons";
import { useOverlay } from "./useOverlay";
import type { HistoryDetail } from "@/lib/api/contract";
import { dateAndTime, dateOnly, ingredientNames, kindLabel } from "@/lib/ui/history";
import { useLang, useStrings } from "./useLang";

export function PastScanTop({ detail, onBack }: { detail: HistoryDetail; onBack: () => void }) {
  const strings = useStrings();
  const lang = useLang();
  const p = strings.past;
  const source = detail.scan.source === "photo" ? "photo" : "manual";
  return (
    <>
      <button type="button" className={styles.back} onClick={onBack}>
        <BackIcon />
        {p.back}
      </button>
      <section aria-label={p.details} className={styles.card}>
        <h2 className={styles.cardTitle}>{p.title}</h2>
        <dl className={styles.rows}>
          <div>
            <dt>{p.when}</dt>
            <dd>{dateAndTime(detail.created_at, lang)}</dd>
          </div>
          <div>
            <dt>{p.kind}</dt>
            <dd>{kindLabel(source, strings)}</dd>
          </div>
          <div>
            <dt>{p.ingredients}</dt>
            <dd>{ingredientNames(detail.scan.ingredients)}</dd>
          </div>
        </dl>
        <p className={styles.asOf}>{p.asOf(dateOnly(detail.created_at, lang))}</p>
      </section>
    </>
  );
}

export function DeleteButton({ onPress }: { onPress: () => void }) {
  const strings = useStrings();
  return (
    <button type="button" className={styles.delete} onClick={onPress}>
      <TrashIcon />
      {strings.past.delete}
    </button>
  );
}

export type DeleteOutcome = "deleted" | "failed" | "session_ended";

interface DialogProps {
  hasPhoto: boolean;
  onDelete: () => Promise<DeleteOutcome>;
  onKeep: () => void;
  onDeleted: (outcome: "deleted" | "session_ended") => void;
  fallback: () => HTMLElement | null;
}

/** "Delete this scan?" (UPDATES-06 §5): focus starts on Keep it; nothing closes it while deleting. */
export function DeleteDialog({ hasPhoto, onDelete, onKeep, onDeleted, fallback }: DialogProps) {
  const strings = useStrings();
  const d = strings.deleteScan;
  const box = useRef<HTMLDivElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [phase, setPhase] = useState<"confirm" | "deleting" | "failed">("confirm");
  const busy = phase === "deleting";
  const trap = useOverlay(box, { initial: keep, onEscape: () => (busy ? undefined : onKeep()), fallback });

  async function confirm() {
    if (busy) return;
    setPhase("deleting");
    const outcome = await onDelete();
    if (outcome === "failed") setPhase("failed");
    else onDeleted(outcome);
  }

  return (
    <div className={styles.layer}>
      <button type="button" className={styles.dim} aria-hidden="true" tabIndex={-1} onClick={() => (busy ? undefined : onKeep())} />
      <div ref={box} role="alertdialog" aria-modal="true" aria-labelledby={titleId} className={styles.dialog} onKeyDown={trap}>
        <h2 id={titleId} className={styles.dialogTitle}>
          {d.title}
        </h2>
        <p className={styles.dialogBody}>{hasPhoto ? d.withPhoto : d.withoutPhoto}</p>
        {phase === "failed" && (
          <div role="alert" className={styles.alert}>
            <WarningIcon size={22} />
            <span>{d.failed}</span>
          </div>
        )}
        <button type="button" className={styles.confirm} disabled={busy} onClick={() => void confirm()}>
          {busy ? d.deleting : d.confirm}
        </button>
        <button ref={keep} type="button" className={buttons.secondary} disabled={busy} onClick={onKeep}>
          {d.keep}
        </button>
      </div>
    </div>
  );
}
