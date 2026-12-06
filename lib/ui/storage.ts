/*
 * A small value kept on this device: in localStorage, or in sessionStorage where that is
 * unavailable (blocked storage, some private modes). Every access may throw; a failure reads as
 * "nothing stored" and a write that no store accepts is dropped. Never sent to the server.
 */

function stores(key: string): Storage[] {
  const out: Storage[] = [];
  for (const get of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const s = get();
      // Some browsers expose the object but throw on use.
      s.getItem(key);
      out.push(s);
    } catch {
      /* unavailable */
    }
  }
  return out;
}

/** The value of `key` in the first store that has it. */
export function readStored(key: string): string | null {
  for (const s of stores(key)) {
    try {
      const v = s.getItem(key);
      if (v !== null) return v;
    } catch {
      /* next store */
    }
  }
  return null;
}

/** Remember `value` in the first store that accepts the write; false when none did. */
export function writeStored(key: string, value: string): boolean {
  for (const s of stores(key)) {
    try {
      s.setItem(key, value);
      return true;
    } catch {
      /* next store */
    }
  }
  return false;
}
