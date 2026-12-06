/*
 * The shape of a translation (docs/ui/UPDATES-07.md §3): exactly the keys of en.ts, each value
 * either the translated text or UNTRANSLATED, which shows the English text. Function strings keep
 * their parameters and may reorder them freely.
 */

/** A key not translated yet: English is shown in its place. */
export const UNTRANSLATED = Symbol.for("bsproof.untranslated");
export type Untranslated = typeof UNTRANSLATED;

/** Every string literal of en.ts widened to string: what any language may hold. */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : T extends readonly unknown[]
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : { readonly [K in keyof T]: Widen<T[K]> };

/** A language file: the same keys as en.ts; each text translated or UNTRANSLATED. */
export type Translation<T> = T extends string
  ? string | Untranslated
  : T extends (...args: infer A) => string
    ? ((...args: A) => string) | Untranslated
    : { readonly [K in keyof T]: Translation<T[K]> };
