"use client";
/*
 * The live rear camera for the Scan screen. Runs only while the screen is shown and the
 * tab is visible, so the phone's camera light goes off on List or in the background.
 * Needs a secure context (HTTPS or localhost); otherwise, or when the person refuses,
 * the status is "unavailable".
 */
import { useEffect, useRef, useState, type RefObject } from "react";

export type CameraStatus = "starting" | "live" | "unavailable";

export function useCamera(): { videoRef: RefObject<HTMLVideoElement | null>; status: CameraStatus } {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>("starting");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
    }

    async function start() {
      if (stream || document.hidden) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unavailable");
        return;
      }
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
        setStatus("live");
      } catch {
        if (!cancelled) setStatus("unavailable");
      }
    }

    function onVisibility() {
      if (document.hidden) stop();
      else void start();
    }

    void start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, []);

  return { videoRef, status };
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
 * The frame as the JPEG that POST /api/scan receives (UPDATES-02 §2). The camera's own
 * resolution (about 1-3 MB) is well under the route's 12 MB limit.
 */
export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}
