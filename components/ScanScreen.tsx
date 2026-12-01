"use client";
import { useEffect, useRef, useState } from "react";

import controls from "./controls.module.css";
import styles from "./ScanScreen.module.css";
import { captureFrame, toJpeg, useCamera } from "./useCamera";
import { strings } from "@/lib/ui/strings";

/** The flash before the Grading screen (docs/ui/UPDATES-02.md §2). */
const FLASH_MS = 180;

interface Props {
  /** The captured photo, after the flash: starts the Grading flow. */
  onPhoto: (photo: Blob) => void;
  /** Why the last scan could not be graded, shown in the hint pill until the next shot. */
  notice: string | null;
}

/** Live rear camera behind a lime-cornered frame; the shutter captures, flashes and grades. */
export function ScanScreen({ onPhoto, notice }: Props) {
  const { videoRef, status } = useCamera();
  const [flash, setFlash] = useState(false);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function shoot() {
    const video = videoRef.current;
    if (busy.current || !video) return;
    const frame = captureFrame(video);
    if (!frame) return;
    busy.current = true;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!still) setFlash(true);
    const flashed = new Promise<void>((done) => {
      timer.current = window.setTimeout(done, still ? 0 : FLASH_MS);
    });
    const [photo] = await Promise.all([toJpeg(frame), flashed]);
    busy.current = false;
    setFlash(false);
    if (photo) onPhoto(photo);
  }

  const unavailable = status === "unavailable";
  const hint = unavailable ? strings.scan.cameraNeeded : (notice ?? strings.scan.hint);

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
        <button type="button" className={controls.round} aria-label={strings.scan.shutter} disabled={status !== "live"} onClick={() => void shoot()}>
          <span className={controls.roundFill} />
        </button>
      </div>
      {flash && <div className={styles.flash} aria-hidden="true" />}
    </main>
  );
}
