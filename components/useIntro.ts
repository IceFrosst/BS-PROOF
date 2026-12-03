"use client";
/*
 * Whether the app-opening screen is showing (docs/ui/UPDATES-04.md §2), as a tiny external
 * store read with useSyncExternalStore:
 *   boot   on the server and while hydrating: the flag cannot be read yet (a blank surface)
 *   intro  first visit: the opening screen, for at least MIN_INTRO_MS and until the fonts are ready
 *   done   the app (Scan first)
 * The decision is made once per page load; the flag is written as the screen starts, so a
 * reload partway through does not replay it.
 */
import { useSyncExternalStore } from "react";

import { markIntroSeen, seenIntro } from "@/lib/ui/intro";

export type IntroPhase = "boot" | "intro" | "done";

/** The opening screen stays at least this long (UPDATES-04 §2). */
export const MIN_INTRO_MS = 2400;

let phase: IntroPhase | null = null;
const listeners = new Set<() => void>();

function decide(): IntroPhase {
  if (phase) return phase;
  if (seenIntro()) {
    phase = "done";
    return phase;
  }
  markIntroSeen();
  phase = "intro";
  const minimum = new Promise((done) => window.setTimeout(done, MIN_INTRO_MS));
  const fonts = document.fonts?.ready.catch(() => undefined) ?? Promise.resolve();
  void Promise.all([minimum, fonts]).then(() => {
    phase = "done";
    listeners.forEach((l) => l());
  });
  return phase;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribe, decide, () => "boot");
}
