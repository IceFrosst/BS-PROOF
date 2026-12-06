"use client";
/*
 * The interface language and its text (docs/ui/UPDATES-07.md): every component that shows text
 * calls useStrings(). A choice re-renders every subscriber in place, so the screen, a typed email,
 * a scan in progress and any open menu or overlay are kept, with no reload.
 */
import { useSyncExternalStore } from "react";

import { getLang, getServerLang, subscribeLang, type Lang } from "@/lib/ui/lang";
import { stringsFor, type Strings } from "@/lib/ui/strings";

export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getServerLang);
}

export function useStrings(): Strings {
  return stringsFor(useLang());
}
