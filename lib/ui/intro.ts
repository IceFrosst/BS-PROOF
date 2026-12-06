/*
 * The app-opening screen is shown only on a person's first visit (docs/ui/UPDATES-04.md §2,
 * founder 2026-12-03). Remembered in localStorage; where that is unavailable (blocked storage,
 * some private modes), in sessionStorage, so it shows once per session; where both are
 * unavailable, in memory, so it shows once per page load. Every access may throw.
 */
import { readStored, writeStored } from "./storage";

export const INTRO_KEY = "bsproof.seen_intro";

let seenInMemory = false;

/** Has this person seen the opening screen before? */
export function seenIntro(): boolean {
  return seenInMemory || readStored(INTRO_KEY) === "1";
}

/** Remember it in the first store that accepts the write. */
export function markIntroSeen(): void {
  seenInMemory = true;
  writeStored(INTRO_KEY, "1");
}

/** Tests only: forget the in-memory flag. */
export function resetIntroMemory(): void {
  seenInMemory = false;
}
