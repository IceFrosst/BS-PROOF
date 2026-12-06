/*
 * The interface text per language (docs/ui/UPDATES-07.md §3). en.ts is complete and the source
 * of truth; lt.ts and ca.ts have the same keys, and any key still UNTRANSLATED shows English, so
 * the app never shows a blank or a raw key. Components read it with useStrings()
 * (components/useLang.ts).
 */
import { ca } from "./ca";
import { en } from "./en";
import { lt } from "./lt";
import { UNTRANSLATED, type Widen } from "./translation";
import type { Lang } from "@/lib/ui/lang";

export type Strings = Widen<typeof en>;

/** `translated` over `english`, key by key; UNTRANSLATED (or anything missing) keeps English. */
export function withFallback(english: unknown, translated: unknown): unknown {
  if (translated === UNTRANSLATED || translated === undefined || translated === null) return english;
  if (typeof english === "string") return typeof translated === "string" && translated.trim() !== "" ? translated : english;
  if (typeof english === "function") return typeof translated === "function" ? translated : english;
  if (Array.isArray(english)) {
    const list = Array.isArray(translated) ? translated : [];
    return english.map((item, i) => withFallback(item, list[i]));
  }
  if (english && typeof english === "object") {
    const source = typeof translated === "object" ? (translated as Record<string, unknown>) : {};
    return Object.fromEntries(Object.entries(english).map(([k, v]) => [k, withFallback(v, source[k])]));
  }
  return english;
}

const FILES = { en, lt, ca } as const;
const built = new Map<Lang, Strings>();

/** The text of one language, English wherever it is not translated. Built once per language. */
export function stringsFor(lang: Lang): Strings {
  let s = built.get(lang);
  if (!s) {
    s = (lang === "en" ? en : withFallback(en, FILES[lang])) as Strings;
    built.set(lang, s);
  }
  return s;
}
