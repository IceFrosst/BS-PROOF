/*
 * The device-side photo checks (docs/ui/UPDATES-03.md §2, lib/ui/photo.ts). The shrinking
 * itself needs a real canvas, so it is checked in the browser (tests/e2e/checkpoint3.spec.ts).
 */
import { describe, expect, it } from "vitest";

import { checkPhoto, fitPhoto, MAX_PHOTO_BYTES, scaledSize, SEND_BYTES } from "@/lib/ui/photo";

describe("checkPhoto: PNG, JPEG, WebP or GIF, at most 12 MB", () => {
  it.each(["image/png", "image/jpeg", "image/webp", "image/gif"])("accepts %s", (type) => {
    expect(checkPhoto({ type, size: 1000 })).toBe(true);
  });

  it.each(["image/heic", "image/heif", "image/bmp", "image/tiff", "image/svg+xml", "application/pdf", ""])("refuses %s", (type) => {
    expect(checkPhoto({ type, size: 1000 })).toBe(false);
  });

  it("12 MB exactly is accepted; one byte more is not; an empty file is not", () => {
    expect(MAX_PHOTO_BYTES).toBe(12 * 1024 * 1024);
    expect(checkPhoto({ type: "image/jpeg", size: MAX_PHOTO_BYTES })).toBe(true);
    expect(checkPhoto({ type: "image/jpeg", size: MAX_PHOTO_BYTES + 1 })).toBe(false);
    expect(checkPhoto({ type: "image/jpeg", size: 0 })).toBe(false);
  });

  it("the size sent stays under Vercel's 4.5 MB request limit", () => {
    expect(SEND_BYTES).toBeLessThan(4.5 * 1000 * 1000);
  });
});

describe("fitPhoto and scaledSize", () => {
  it("sends a photo already small enough unchanged, in its own type", async () => {
    const small = new Blob([new Uint8Array(1000)], { type: "image/png" });
    expect(await fitPhoto(small)).toBe(small);
  });

  it("scales the longest side down, never up, keeping the proportions", () => {
    expect(scaledSize(4000, 3000, 3072)).toEqual({ width: 3072, height: 2304 });
    expect(scaledSize(3000, 4000, 3072)).toEqual({ width: 2304, height: 3072 });
    expect(scaledSize(1920, 1080, 3072)).toEqual({ width: 1920, height: 1080 });
  });
});
