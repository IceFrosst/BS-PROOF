/*
 * Google Identity Services: the script, loaded only when a sign-in view first shows (so the
 * browser contacts Google nowhere else), and the one-time nonce. Google signs the SHA-256 of the
 * nonce into the ID token; Supabase gets the raw value and checks the two match, so a stolen ID
 * token cannot be replayed into a session.
 */
export const GIS_SRC = "https://accounts.google.com/gsi/client";

export interface GisButtonOptions {
  type: "standard";
  theme: "outline" | "filled_black";
  size: "large";
  text: "signin_with";
  shape: "pill";
  logo_alignment: "left";
  width: number;
  /** The button's language (UPDATES-07 §3): Google writes and localizes the text itself. */
  locale?: string;
  click_listener?: () => void;
}

export interface GisId {
  initialize(config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    nonce: string;
    auto_select: boolean;
    cancel_on_tap_outside: boolean;
    itp_support: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: GisButtonOptions): void;
  disableAutoSelect?(): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GisId } };
  }
}

/** Google's widest button, and the narrowest it allows. */
export const GIS_MAX_WIDTH = 400;
export const GIS_MIN_WIDTH = 200;

/** The button width for a container: its width, within Google's limits. */
export function gisWidth(container: number): number {
  return Math.max(GIS_MIN_WIDTH, Math.min(GIS_MAX_WIDTH, Math.floor(container)));
}

let loading: Promise<GisId> | null = null;

/** The GIS API, loading the script once. Rejects when it cannot load (offline, blocked). */
export function loadGis(): Promise<GisId> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  if (loading) return loading;
  loading = new Promise<GisId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error("gis missing"));
    };
    script.onerror = () => reject(new Error("gis failed"));
    document.head.appendChild(script);
  }).catch((err: unknown) => {
    loading = null; // a later view may try again
    document.querySelector(`script[src="${GIS_SRC}"]`)?.remove();
    throw err;
  });
  return loading;
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** A fresh nonce: `raw` for Supabase, `hashed` (SHA-256, hex) for Google. */
export async function newNonce(): Promise<{ raw: string; hashed: string }> {
  const random = new Uint8Array(32);
  crypto.getRandomValues(random);
  const raw = hex(random.buffer);
  const hashed = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)));
  return { raw, hashed };
}
