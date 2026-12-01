"use client";
import { useEffect, useRef, useState } from "react";

import controls from "./controls.module.css";
import styles from "./ScanScreen.module.css";
import { captureFrame, useCamera } from "./useCamera";
import { strings } from "@/lib/ui/strings";

const FLASH_MS = 140;
const TAKEN_MS = 1600;

/** Live rear camera behind a lime-cornered frame; the shutter captures and flashes. */
export function ScanScreen() {
  const { videoRef, status } = useCamera();
  const [flash, setFlash] = useState(false);
  const [taken, setTaken] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function shoot() {
    const video = videoRef.current;
    if (!video || !captureFrame(video)) return;
    timers.current.forEach(clearTimeout);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTaken(true);
    if (!still) setFlash(true);
    timers.current = [window.setTimeout(() => setFlash(false), FLASH_MS), window.setTimeout(() => setTaken(false), TAKEN_MS)];
  }

  const unavailable = status === "unavailable";
  const hint = unavailable ? strings.scan.cameraNeeded : taken ? strings.scan.taken : strings.scan.hint;

  return (
    <main className={styles.screen}>
      <div className={styles.backdrop} aria-hidden="true" />
      <video ref={videoRef} className={styles.video} aria-label={strings.scan.preview} data-status={status} playsInline muted autoPlay />
      <div className={styles.stage}>
        <div className={styles.frame} data-testid="scan-frame">
          <span className={styles.corner} data-c="tl" />
          <span className={styles.corner} data-c="tr" />
          <span className={styles.corner} data-c="bl" />
          <span className={styles.corner} data-c="br" />
        </div>
      </div>
      <div className={controls.band}>
        <p className={controls.hint} aria-live="polite">
          {hint}
        </p>
        <button type="button" className={controls.round} aria-label={strings.scan.shutter} disabled={status !== "live"} onClick={shoot}>
          <span className={controls.roundFill} />
        </button>
      </div>
      {flash && <div className={styles.flash} aria-hidden="true" />}
    </main>
  );
}
