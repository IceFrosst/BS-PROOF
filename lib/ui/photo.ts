/*
 * Photos are checked and, when needed, shrunk on the device before POST /api/scan
 * (docs/ui/UPDATES-03.md §2, founder 2026-12-02).
 *
 * - `checkPhoto`: the route's own rule (PNG, JPEG, WebP or GIF, at most 12 MB). A gallery
 *   file that fails it shows "That photo can't be used" without calling the API.
 * - `fitPhoto`: every photo sent (camera or gallery) is at most SEND_BYTES. Vercel refuses a
 *   request body over 4.5 MB (413 FUNCTION_PAYLOAD_TOO_LARGE) before the route sees it, so
 *   the route's 12 MB is only reachable off Vercel. A photo over SEND_BYTES is redrawn as a
 *   JPEG, longest side at most 3072 px, quality 0.85, then smaller steps until it fits. A
 *   photo already small enough is sent unchanged, in its own type.
 */

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
/** The route's limit (app/api/scan/route.ts MAX_BYTES) and the limit the error screen states. */
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
/** What is sent: under Vercel's 4.5 MB request limit, with room for the multipart envelope. */
export const SEND_BYTES = 4 * 1024 * 1024;

/** Tried in order until the JPEG fits SEND_BYTES: longest side (px), JPEG quality. */
export const SHRINK_STEPS: ReadonlyArray<readonly [number, number]> = [
  [3072, 0.85],
  [3072, 0.7],
  [2048, 0.8],
  [1600, 0.75],
];

/** Can this file be sent at all? Type and size, as the route checks them. */
export function checkPhoto(file: { type: string; size: number }): boolean {
  return (ACCEPTED_TYPES as readonly string[]).includes(file.type) && file.size > 0 && file.size <= MAX_PHOTO_BYTES;
}

/** The size to draw at so the longest side is at most `longest` (never enlarged). */
export function scaledSize(width: number, height: number, longest: number): { width: number; height: number } {
  const scale = Math.min(1, longest / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * The photo to send, at most SEND_BYTES; null when it cannot be decoded or made small
 * enough (the "photo can't be used" screen). Browser only (createImageBitmap, canvas).
 */
export async function fitPhoto(photo: Blob): Promise<Blob | null> {
  if (photo.size <= SEND_BYTES) return photo;
  let bitmap: ImageBitmap;
  try {
    // EXIF orientation is applied, so a phone photo stays upright.
    bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  try {
    for (const [longest, quality] of SHRINK_STEPS) {
      const { width, height } = scaledSize(bitmap.width, bitmap.height, longest);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      // A transparent PNG becomes JPEG: paint white behind it, not black.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      const out = await encode(canvas, quality);
      if (out && out.size <= SEND_BYTES) return out;
    }
    return null;
  } finally {
    bitmap.close();
  }
}
