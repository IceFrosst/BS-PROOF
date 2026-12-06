"use client";
/*
 * Scan (docs/ui/UPDATES-01.md §4, UPDATES-02.md §2, UPDATES-03.md §2 and §4): the live rear
 * camera behind a lime-cornered frame; the shutter captures, flashes and grades; the gallery
 * button sends a chosen picture the same way. When the camera is refused or missing, a
 * message replaces the preview, the shutter is disabled and the gallery still works.
 */
import { useEffect, useRef, useState } from "react";

import controls from "./controls.module.css";
import { CameraOffIcon, PictureIcon } from "./icons";
import styles from "./ScanScreen.module.css";
import { buttonStyles, StateMessage } from "./StateMessage";
import { captureFrame, toJpeg, useCamera } from "./useCamera";
import { ACCEPTED_TYPES } from "@/lib/ui/photo";
import { useStrings } from "./useLang";

/** The flash before the Grading screen (docs/ui/UPDATES-02.md §2). */
const FLASH_MS = 180;

interface Props {
  /** A camera photo, after the flash: starts the Grading flow. */
  onPhoto: (photo: Blob) => void;
  /** A picture from the gallery, unchecked: AppShell checks it (lib/ui/photo.ts). */
  onGallery: (file: File) => void;
  /** "Choose from the list" on the camera-denied message. */
  onList: () => void;
  /**
   * Checked when the shutter or the gallery button is pressed, before anything is captured or
   * chosen (UPDATES-06 §2): false (signed out where a photo needs sign-in) and nothing happens
   * here; AppShell opens the sign-in prompt.
   */
  mayCapture: () => boolean;
}

export function ScanScreen({ onPhoto, onGallery, onList, mayCapture }: Props) {
  const strings = useStrings();
  const { videoRef, status, blocked, retry } = useCamera();
  const [flash, setFlash] = useState(false);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function shoot() {
    const video = videoRef.current;
    if (busy.current || !video) return;
    if (!mayCapture()) return;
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

  const off = status === "denied" || status === "none";

  return (
    <main className={styles.screen} data-camera={off ? "off" : "on"}>
      {!off && <div className={styles.backdrop} aria-hidden="true" />}
      {/* Kept mounted (hidden when off) so a retry's stream has somewhere to go. */}
      <video
        ref={videoRef}
        className={styles.video}
        aria-label={strings.scan.preview}
        data-status={status}
        hidden={off}
        playsInline
        muted
        autoPlay
      />
      {!off && (
        <div className={styles.stage}>
          <div className={styles.frame} data-testid="scan-frame">
            <span className={styles.corner} data-c="tl" />
            <span className={styles.corner} data-c="tr" />
            <span className={styles.corner} data-c="bl" />
            <span className={styles.corner} data-c="br" />
          </div>
        </div>
      )}
      {off && (
        <div className={styles.denied}>
          <StateMessage icon={<CameraOffIcon />} title={strings.cameraDenied.title} body={strings.cameraDenied.body}>
            {status === "denied" && (
              <button type="button" className={`${buttonStyles.primary} ${styles.firstAction}`} onClick={retry}>
                {strings.cameraDenied.allow}
              </button>
            )}
            {blocked && (
              <p className={styles.blocked} role="status">
                {strings.cameraDenied.blocked}
              </p>
            )}
            <button type="button" className={buttonStyles.secondary} onClick={onList}>
              {strings.cameraDenied.toList}
            </button>
          </StateMessage>
        </div>
      )}
      <div className={controls.band}>
        {!off && (
          <p className={controls.hint} aria-live="polite">
            {strings.scan.hint}
          </p>
        )}
        <button
          type="button"
          className={`${controls.round} ${off ? controls.roundOnPage : ""}`}
          aria-label={strings.scan.shutter}
          disabled={status !== "live"}
          onClick={() => void shoot()}
        >
          <span className={controls.roundFill} />
        </button>
      </div>
      <div className={styles.galleryAt}>
        <button type="button" className={styles.gallery} aria-label={strings.scan.gallery} onClick={() => mayCapture() && picker.current?.click()}>
          <PictureIcon />
        </button>
        <input
          ref={picker}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          hidden
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            // Cleared, so choosing the same file again still fires.
            e.currentTarget.value = "";
            if (file) onGallery(file);
          }}
        />
      </div>
      {flash && <div className={styles.flash} aria-hidden="true" />}
    </main>
  );
}
