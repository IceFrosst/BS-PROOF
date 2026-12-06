/*
 * THE BROWSER SIGN-IN (checkpoint 6, docs/ui/UPDATES-06.md §2-3, founder 2026-12-06). The one
 * place the browser holds a session. Server side: lib/auth/server-auth.ts.
 *
 * - Google Identity Services gives an ID token (components/GoogleButton.tsx); Supabase turns it
 *   into a session (`signInWithIdToken`, with a one-time nonce). The session lives in
 *   localStorage (supabase-js's default) and refreshes itself.
 * - Every API call asks `accessToken()` at the moment it is sent (supabase-js refreshes an
 *   expired token there).
 * - THE SESSION ENDED: supabase-js signs out without us asking (the refresh failed), or the API
 *   answers that the token is no longer good (`sessionEnded()`). The session is dropped and
 *   `ended` is set, so the next sign-in view says "Your session ended…"; signing in clears it.
 * - PUBLIC KEYS ONLY: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (subject to row
 *   level security; this module reads no table) and NEXT_PUBLIC_GOOGLE_CLIENT_ID. Missing any:
 *   sign-in is not configured, and the state is signed out for good.
 * - supabase-js is loaded only in the browser, on first use (a dynamic import).
 *
 * A store for useSyncExternalStore (components/useAuth.ts). Never throws.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type AuthState =
  /** Not read yet (the first render, before localStorage is read). */
  | { status: "unknown" }
  | { status: "signed_out"; ended: boolean }
  | { status: "signed_in"; email: string | null };

export type SignInResult = "ok" | "failed" | "offline";

function trimmed(v: string | undefined): string | null {
  const s = (v ?? "").trim();
  return s || null;
}

// Literal process.env.NEXT_PUBLIC_* reads: Next.js inlines these at build time.
const CONFIG = {
  url: trimmed(process.env.NEXT_PUBLIC_SUPABASE_URL),
  anonKey: trimmed(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  googleClientId: trimmed(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID),
};

/** All three public values set: the Google button can work on this build. */
export function signInConfigured(): boolean {
  return Boolean(CONFIG.url && CONFIG.anonKey && CONFIG.googleClientId);
}

export function googleClientId(): string | null {
  return CONFIG.googleClientId;
}

const SIGNED_OUT: AuthState = { status: "signed_out", ended: false };
const UNKNOWN: AuthState = { status: "unknown" };

let state: AuthState = UNKNOWN;
const listeners = new Set<() => void>();
let client: Promise<SupabaseClient | null> | null = null;
/** A sign-out we asked for (log out, or an ended session already marked): not "ended". */
let expectSignOut = false;

function set(next: AuthState) {
  state = next;
  for (const l of listeners) l();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  void getClient();
  return () => listeners.delete(listener);
}

export function getState(): AuthState {
  return state;
}

export function getServerState(): AuthState {
  return UNKNOWN;
}

function emailOf(session: { user?: { email?: string | null } } | null): string | null {
  const email = session?.user?.email;
  return typeof email === "string" && email ? email : null;
}

/** The client, created once; null when sign-in is not configured (state: signed out). */
function getClient(): Promise<SupabaseClient | null> {
  if (client) return client;
  client = (async () => {
    if (typeof window === "undefined" || !signInConfigured()) {
      set(SIGNED_OUT);
      return null;
    }
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const c = createClient(CONFIG.url!, CONFIG.anonKey!, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      });
      c.auth.onAuthStateChange((event, session) => {
        if (session) {
          set({ status: "signed_in", email: emailOf(session) });
        } else if (event === "SIGNED_OUT") {
          const ended = !expectSignOut;
          expectSignOut = false;
          set({ status: "signed_out", ended: ended || (state.status === "signed_out" && state.ended) });
        }
      });
      const { data } = await c.auth.getSession();
      if (data.session) set({ status: "signed_in", email: emailOf(data.session) });
      else if (state.status === "unknown") set(SIGNED_OUT);
      return c;
    } catch {
      set(SIGNED_OUT);
      return null;
    }
  })();
  return client;
}

/** The current access token (refreshed if it had expired), or null when nobody is signed in. */
export async function accessToken(): Promise<string | null> {
  const c = await getClient();
  if (!c) return null;
  try {
    const { data } = await c.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** `Authorization` for an API call, or nothing when signed out. */
export async function authHeader(): Promise<Record<string, string>> {
  const token = await accessToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}

/** A Google ID token -> a Supabase session. `nonce` is the raw value whose hash Google signed. */
export async function signInWithGoogle(idToken: string, nonce: string): Promise<SignInResult> {
  const c = await getClient();
  if (!c) return "failed";
  try {
    const { data, error } = await c.auth.signInWithIdToken({ provider: "google", token: idToken, nonce });
    if (error || !data.session) return typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "failed";
    set({ status: "signed_in", email: emailOf(data.session) });
    return "ok";
  } catch {
    return typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "failed";
  }
}

/** Drop the local session without asking Supabase (it is already dead). */
async function dropLocal(): Promise<void> {
  const c = await getClient();
  if (!c) return;
  expectSignOut = true;
  try {
    await c.auth.signOut({ scope: "local" });
  } catch {
    /* the state below is what matters */
  }
  expectSignOut = false;
}

/** The API said the token is no longer good: signed out, and the next prompt says so. */
export async function sessionEnded(): Promise<void> {
  await dropLocal();
  set({ status: "signed_out", ended: true });
}

/** The "Your session ended" line has been shown and the view closed: forget it. */
export function clearEnded(): void {
  if (state.status === "signed_out" && state.ended) set(SIGNED_OUT);
}

/** Log out: the session is revoked on Supabase when it answers, and dropped here either way. */
export async function logOut(): Promise<void> {
  const c = await getClient();
  if (c) {
    expectSignOut = true;
    try {
      const { error } = await c.auth.signOut();
      if (error) await c.auth.signOut({ scope: "local" });
    } catch {
      try {
        await c.auth.signOut({ scope: "local" });
      } catch {
        /* the state below is what matters */
      }
    }
    expectSignOut = false;
  }
  if (typeof window !== "undefined") window.google?.accounts?.id?.disableAutoSelect?.();
  set(SIGNED_OUT);
}
