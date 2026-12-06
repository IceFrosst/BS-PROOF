"use client";
/*
 * The language switch (docs/ui/UPDATES-07.md §2): EN, LT, CA. In the menu, above Light/Dark (the
 * same container as the theme switch); on PC in the waiting list header, left of the theme
 * toggle. Each button carries its language's code (never translated), its own `lang`, and its
 * name in its own language as the accessible name; the group label follows the chosen language.
 * A press changes the whole interface at once and is remembered on this device (lib/ui/lang.ts).
 */
import styles from "./LanguageSwitch.module.css";
import { useLang, useStrings } from "./useLang";
import { chooseLang, LANG_NAMES, LANGS } from "@/lib/ui/lang";

export function LanguageSwitch({ variant }: { variant: "menu" | "header" }) {
  const strings = useStrings();
  const lang = useLang();
  return (
    <div role="group" aria-label={strings.menu.language} className={styles.switch} data-variant={variant}>
      {LANGS.map((l) => (
        <button key={l} type="button" lang={l} aria-label={LANG_NAMES[l].name} aria-pressed={lang === l} onClick={() => chooseLang(l)}>
          {LANG_NAMES[l].code}
        </button>
      ))}
    </div>
  );
}
