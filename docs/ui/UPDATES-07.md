# BSProof UI: checkpoint 7 (2026-12-06)

Scope: the **language switch (EN / LT / CA)**. A small checkpoint on top of `UPDATES-01.md` to
`UPDATES-06.md`; where they disagree, this file wins. **No backend change is asked for.** It
finally makes real the "English only for now; Lithuanian and Catalan later" decision: the switch
and the structure are built now, the translations come later.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-07.md` | this file |
| `docs/ui/design/*.dc.html` (76 files) | design source. **Delete the 72 files from checkpoint 6 and use these.** Every screen file changed only because the shared menu and PC header now contain the switch. 4 files are new: `menu-language-en-light`, `-lt-light`, `-ca-light` and `menu-language-en-dark` |
| `docs/ui/UPDATES-01.md` to `-06.md`, `docs/ui/assets/` | unchanged |

Design files are a visual reference, not production code.

## 2. The switch

- **Where, phone:** in the hamburger menu, in the bottom block, **directly above** the Light/Dark
  switch, with the same 24 px gap between the blocks. Nothing else in the menu moves. See
  `menu-language-*`.
- **Where, PC:** in the header of the waiting list page, **to the left of the theme toggle** (12 px
  gap). Everywhere else on PC the app uses the phone layout, so the hamburger menu has it there.
  See `waitlist-pc-light`.
- **What it is:** a group of three buttons, **EN**, **LT**, **CA**, in that order.
  - Phone (menu): the same container as the theme switch: 4 px padding, 4 px gaps, 16 px radius, 1 px
    `line` border; three equal buttons, 44 px high, 12 px radius, 14 px / 700.
  - PC header: 3 px padding, 2 px gaps, 16 px radius, 1 px `line` border; buttons min 48 px wide, 40 px
    high, 12 px radius, 14 px / 700, 10 px side padding.
- **Colors:** the selected button uses the same fill as the selected theme button (light theme:
  `#10201A` fill, `#D9EF73` text; dark theme: `#D9EF73` fill, `#10201A` text). The others are
  transparent with `ink` text.
- **Visible text** is the two-letter code only. **Accessibility:** the container is
  `role="group"` with `aria-label="Language"`; each button is a real `<button>` with `aria-pressed`,
  the `lang` attribute of its own language (`en`, `lt`, `ca`) and an `aria-label` in its own
  language: "English", "Lietuvių", "Català". The group label itself is a UI string and follows the
  chosen language.
- **Behavior:** choosing a language changes the whole interface at once, **without reloading** and
  without leaving the current screen, losing a typed email, closing the menu or losing a scan in
  progress. The menu stays open. Set `<html lang>` to the chosen language.

## 3. What gets translated, and what does not

- **Every string goes in the strings file** (already the rule). Create **one file per language**
  with the **same keys**: `en` is complete and is the source of truth. **Do not machine-translate.**
  I will provide the Lithuanian and Catalan text. Until then `lt` and `ca` must exist with the same
  keys and **fall back to the English text for any missing key**, so the app never shows a blank or a
  raw key.
- Add a **test that every key in `en` exists in `lt` and `ca`** (or is explicitly marked as not yet
  translated), and a test that no screen contains a hard-coded user-facing string.
- **Not translated:** the name **BSProof**, **Lithuania BIO**, the language codes, ingredient and
  supplement names that come from the data, and letters of the grades (A, B, C, D, F, ?).
- **Google's sign-in button** localizes itself: pass it the chosen language and do not draw or reword
  it (see `UPDATES-06.md`).
- **Text that comes from the API** (the invalid-address messages from the waiting list, and any grade
  explanation text it returns) is not under the strings file's control. **Tell me in your plan which
  of these are language-dependent and what the API can do about it.** Do not translate them in the
  frontend.
- **Date and time** (History, the past-scan card) follow the chosen language's format. Numbers and
  the letters in grades do not change.
- Layout: Lithuanian and Catalan are usually longer than English. Nothing may be clipped, overlap or
  break at a 320 px width or at 200% text size. If a string does not fit, make the component grow; do
  not shorten the text.

## 4. First visit and remembering

- **The first time**, pick the language from the browser's preferred languages: `lt` or `ca` if
  that is the first of the three supported languages in the list, otherwise `en`. **Propose the exact
  rule in your plan.**
- **Remember the choice on this device** (local storage or a cookie; propose which). Do **not** save
  it to the account: we store only the email, an account id and the scans, and no language setting.
  A person who signs in on another device chooses there.
- The choice **does not change** when the person signs in or out.
- An optional `?lang=en|lt|ca` in the address may set the language for that visit (useful for the
  QR codes). Propose whether to support it; if yes it overrides the browser language on the first
  visit only and is remembered like a manual choice.

## 5. Known open points (do not decide them)

- The Lithuanian and Catalan text: coming from me.
- Whether the "How it works" text and the grading explanation get translated at all in the first round:
  decide with me after the UI strings, not before.
- Everything listed as open in `UPDATES-04.md` to `UPDATES-06.md` stays open.
