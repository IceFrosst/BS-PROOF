"use client";
/* Is this the PC layout (lib/ui/waitlist.ts WIDE_QUERY, 1024 px and wider)? Live, so the
 * layout follows a resized window. False on the server and while hydrating; the app shows a
 * blank surface until then anyway (useIntro). */
import { useSyncExternalStore } from "react";

import { WIDE_QUERY } from "@/lib/ui/waitlist";

function subscribe(listener: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE_QUERY).matches, () => false);
}
