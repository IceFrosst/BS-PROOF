"use client";
/*
 * The live rear camera for the Scan screen. Runs only while the screen is shown and the
 * tab is visible, so the phone's camera light goes off on List or in the background.
 *
 * Status (docs/ui/UPDATES-03.md §4, founder 2026-12-02):
 *   live       the preview runs
 *   denied     the person (or the browser) refused, or the camera is busy in another app
 *   none       no camera, or no camera API (not HTTPS): "Allow camera" can never help
 * `retry` asks again ("Allow camera"). A browser that has blocked the camera for good
 * refuses at once without asking; then `blocked` is set and the screen says how to turn it
 * on in the site settings. Where the browser reports permission changes, the camera starts
 * by itself once it is allowed.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type CameraStatus = "starting" | "live" | "denied" | "none";

/** A refusal faster than this came without a prompt: the browser did not ask. */
const NO_PROMPT_MS = 300;

interface Camera {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  /** The last "Allow camera" was refused without asking. */
  blocked: boolean;
  retry: () => void;
}

function failure(err: unknown): CameraStatus {
  const name = err instanceof DOMException ? err.name : "";
  return name === "NotFoundError" || name === "OverconstrainedError" ? "none" : "denied";
}

async function permissionDenied(): Promise<boolean> {
  try {
    const p = await navigator.permissions?.query({ name: "camera" as PermissionName });
    return p?.state === "denied";
  } catch {
    return false;
  }
}

export function useCamera(): Camera {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>("starting");
  const [blocked, setBlocked] = useState(false);
  const startRef = useRef<(asked?: boolean) => Promise<void>>(async () => undefined);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    let permission: PermissionStatus | null = null;

    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
    }

    async function start(asked = false) {
      if (stream || document.hidden) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("none");
        return;
      }
      const began = performance.now();
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          await video.play().catch(() => undefined);
        }
        setBlocked(false);
        setStatus("live");
      } catch (err) {
        if (cancelled) return;
        const next = failure(err);
        setStatus(next);
        if (asked && next === "denied") setBlocked(performance.now() - began < NO_PROMPT_MS || (await permissionDenied()));
      }
    }
    startRef.current = start;

    function onVisibility() {
      if (document.hidden) stop();
      else void start();
    }

    // Allowed in the site settings while this screen is open: start without another tap.
    void navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((p) => {
        if (cancelled) return;
        permission = p;
        p.onchange = () => {
          if (p.state === "granted") void start();
        };
      })
      .catch(() => undefined);

    void start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      if (permission) permission.onchange = null;
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, []);

  const retry = useCallback(() => void startRef.current(true), []);
  return { videoRef, status, blocked, retry };
}

/** Captures the current video frame at the camera's own resolution. */
export function captureFrame(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")?.drawImage(video, 0, 0);
  return canvas;
}

/**
 * The frame as a JPEG (UPDATES-02 §2). The camera's own resolution is usually 0.5-3 MB;
 * `fitPhoto` (lib/ui/photo.ts) shrinks the rare larger one before it is sent.
 */
export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}
