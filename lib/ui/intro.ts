/*
 * The app-opening screen is shown only on a person's first visit (docs/ui/UPDATES-04.md §2,
 * founder 2026-12-03). Remembered in localStorage; where that is unavailable (blocked storage,
 * some private modes), in sessionStorage, so it shows once per session; where both are
 * unavailable, in memory, so it shows once per page load. Every access may throw.
 */

export const INTRO_KEY = "bsproof.seen_intro";

let seenInMemory = false;

function stores(): Storage[] {
  const out: Storage[] = [];
  for (const get of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const s = get();
      // Some browsers expose the object but throw on use.
      s.getItem(INTRO_KEY);
      out.push(s);
    } catch {
      /* unavailable */
    }
  }
  return out;
}

/** Has this person seen the opening screen before? */
export function seenIntro(): boolean {
  if (seenInMemory) return true;
  for (const s of stores()) {
    try {
      if (s.getItem(INTRO_KEY) === "1") return true;
    } catch {
      /* next store */
    }
  }
  return false;
}

/** Remember it in the first store that accepts the write. */
export function markIntroSeen(): void {
  seenInMemory = true;
  for (const s of stores()) {
    try {
      s.setItem(INTRO_KEY, "1");
      return;
    } catch {
      /* next store */
    }
  }
}

/** Tests only: forget the in-memory flag. */
export function resetIntroMemory(): void {
  seenInMemory = false;
}
