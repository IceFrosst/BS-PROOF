"use client";
import { useSyncExternalStore } from "react";

import { getServerState, getState, subscribe, type AuthState } from "@/lib/auth/browser";

/** Who is signed in (lib/auth/browser.ts); "unknown" until the session is read. */
export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, getState, getServerState);
}
