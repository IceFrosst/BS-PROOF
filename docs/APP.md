# The app — API (backend) and the frontend

The Next.js app on Vercel. Since 2026-11-30 (founder) it has two clearly separate halves:

- **Backend** (working, **needs redesign**): the API routes under `app/api/` and the server
  modules they call (`lib/analyze/`, `lib/scan-history/`, `lib/auth/server-auth.ts`,
  `lib/waitlist/`). `POST /api/scan` reads a supplement label (photo or typed) and says
  what can be said about the product.
- **Frontend**: rebuilt feature by feature from Claude Design, only when the founder asks
  (§1, §11). The previous UI (the `/scan` flow, landing and waitlist form, methodology page,
  sign-in, PWA) was deleted 2026-11-30. Checkpoint 1 (2026-12-01): the Scan and List screens;
  checkpoint 2 (2026-12-02): Grading and Grades; checkpoint 3 (2026-12-02): the gallery,
  the error screens, camera denied and the List's states; checkpoint 4 (2026-12-03): the
  app-opening screen and How it works; checkpoint 5 (2026-12-06): the waiting list, and a
  PC layout for its page; checkpoint 6 (2026-12-06): Google sign-in, the account menu,
  History, past scans and deleting one; checkpoint 7 (2026-12-06): the language switch
  (EN / LT / CA; Lithuanian and Catalan text still to come).

Rules are in `CLAUDE.md`; the evidence method is `docs/METHOD.md` (v2) and `docs/V3.md`.
Code cites this file by section number (`APP §4`). Do not renumber; add new sections at the
end. The old UI is recoverable from git (`git show e24b31a:<path>`), and its design history
is `docs/history/2026-09-16-scan-design-log.md`.

**Routes:** `/` (every screen: the waiting list page first on PC, Scan first on a phone), `GET`/`POST /api/scan`, `GET /api/graded`,
`GET /api/history`, `GET`/`DELETE /api/history/<id>`, `GET`/`POST /api/waitlist`, `/robots.txt` (noindex).

---

## 1. Frontend

Each feature returns only when the founder asks for it, implemented from a Claude Design
handoff (`docs/ui/`: the brief `UPDATES-NN.md` and the design files, a visual reference
only) against the API contract (`docs/API.md`: routes, every field and state, real example
answers, enforced by `tests/api-contract.test.ts`), and it keeps the display rules (§11).

**Checkpoint 1** (founder 2026-12-01, `docs/ui/UPDATES-01.md`), phone first, on `/`:

- **Shell** (`components/AppShell.tsx`): a header (menu, the Scan/List switch, a profile
  placeholder), a left menu drawer ("How it works", checkpoint 4; the Light/Dark switch;
  "Powered by" and the partner logo). Both screens live on `/`, switched in place; Scan first.
  Light by default; the switch holds for the visit only (no saved preference yet).
- **Scan** (`ScanScreen.tsx`, `useCamera.ts`): the live rear camera behind a frame that
  shrinks to fit the phone. The camera runs only while Scan is shown and the tab is
  visible. Camera access needs HTTPS or localhost; refused or missing, see checkpoint 3.
- **List** (`ListScreen.tsx`, `Dropdown.tsx`): Supplement and Form pickers over
  `GET /api/graded/` (names only, no grades), never preselecting a form.
- **Text** in `lib/ui/strings/` (one file per language since checkpoint 7). Tokens and
  themes in `app/globals.css`; Manrope via `next/font` (served from this site).
- **Tests:** `tests/e2e/checkpoint1.spec.ts` (Playwright, Chromium's fake camera): both
  screens, every hint state, the menu and theme, axe in both themes, and no overlap at
  360×640, 375×667, 390×844 and 430×932.

**Checkpoint 2** (founder 2026-12-02, `docs/ui/UPDATES-02.md`): the flow
Scan or List → Grading → Grades → "Scan another supplement" → Scan (`AppShell.tsx`).

- **Requests:** the shutter flashes (180 ms) and sends the frame as a JPEG, multipart, to
  `POST /api/scan/`; the List's search sends `ManualScanRequest` (no dose). The photo is
  kept in the browser only, for "About your photo".
- **Grading** (`GradingScreen.tsx`): no header; at least 2 s, and until the answer
  arrives; still with reduced motion.
- **Grades** (`GradesScreen.tsx`, `CardPile.tsx`, `GradeCard.tsx`; view logic and its
  tests in `lib/ui/grades.ts`, `tests/ui-grades.test.ts`): the header without the
  Scan/List switch; "About your photo" (or "About your selection"), "Your Product Grade",
  the draft banner from the API's method flags (once each; none when nothing is graded)
  plus the typed caveat, then one section per entry of `ingredients[]`: a card pile, or
  the "Not graded yet" notice. One card per record, best first (founder 2026-12-02: letters A to F, then "At most X",
  "May be too uncertain", "No letter for this group", "No usable review", "Not graded";
  ties in API order): the outcome's
  `outcome_label`, the group in plain words, the tile and headline by record state
  (`docs/API.md` "Reading a record"), the review's printed effect (`effect_as_printed`)
  with its CI, trials · people and certainty, and the grade's own flags. The pile is as
  tall as its tallest card (at least 424 px), swipes past 60 px or uses the arrows, wraps,
  and exposes only its top card.
- **Founder decisions (2026-12-02, UPDATES-02 §7):** Back on Grading or Grades does what
  "Scan another supplement" does (a history entry is pushed when grading starts); a
  refresh starts on Scan; no link to a Grades screen; the `queue` block is not shown.
  `human_review` cards use provisional wording (none exist today).
- **Tests:** `tests/e2e/checkpoint2.spec.ts`: typed scans against the real backend
  (creatine, vitamin D3), photo scans with the committed example answers, the 2 s minimum,
  swipes, Back, reduced motion, axe in both themes, and no sideways scroll at 360×640,
  390×844 and 430×932.

**Checkpoint 3** (founder 2026-12-02, `docs/ui/UPDATES-03.md`): the gallery, the error
screens, camera denied, the List's states.

- **Gallery** (`ScanScreen.tsx`): a 56 px button right of the shutter opens the image
  picker (PNG, JPEG, WebP, GIF; no `capture`); the picture follows the camera's flow. It
  stays enabled when the camera is refused.
- **Photos checked and shrunk on the device** (`lib/ui/photo.ts`): a gallery file that is
  not PNG, JPEG, WebP or GIF, or is empty or over 12 MB, shows "That photo can't be used"
  without a request. Every photo sent (camera or gallery) is at most 4 MB: Vercel refuses
  a request body over 4.5 MB itself (413 `FUNCTION_PAYLOAD_TOO_LARGE`), so a larger photo
  is redrawn as a JPEG (longest side 3072 px, quality 0.85, then smaller steps). A photo
  already under 4 MB is sent unchanged; one that cannot be decoded is "can't be used".
  Label-read quality at 3072 px is not measured.
- **Error screens** (`ErrorScreen.tsx`, `StateMessage.tsx`): not a label, unreadable,
  photo rejected, scanning paused, offline, generic; the header without the switch. Which
  answer shows which, and each screen's buttons: `lib/ui/scan-answer.ts` (tested row by
  row in `tests/ui-scan-answer.test.ts`). Founder 2026-12-02 additions to the brief's
  table: a typed scan's 503 (the kill switch blocks typed scans too) is generic; a 413 on a
  photo is "photo rejected" whatever its body; 502/504/429 from the platform are generic.
  "Try again" on offline, generic and paused sends the same photo or selection again
  through Grading; on a label or photo problem it returns to Scan. Back on an error screen
  = "Back to scan". Only "Scan another supplement" (and Back on Grades) clears the List's
  choices. Known limit: `label_unreadable` is also the answer when the label model call
  fails, so that screen can blame a good photo (a backend change, for the redesign).
- **Camera denied** (`ScanScreen.tsx`, `useCamera.ts`): the preview, frame and hint give
  way to a message with "Allow camera" (asks again) and "Choose from the list"; the shutter
  is disabled. A refusal without a prompt (under 300 ms, or the permission reads
  `denied`) adds how to unblock it in the site settings; where the browser reports
  permission changes, the camera starts by itself once allowed. No camera at all
  (`NotFoundError`, no camera API) hides "Allow camera".
- **List states** (`ListScreen.tsx`): loading (two pulsing skeletons, still with reduced
  motion, "Loading supplements…"), failed ("Try again" loads again), empty ("Scan a
  label"); search disabled in all three.
- **Tests:** `tests/e2e/checkpoint3.spec.ts`: every error screen and its buttons, the
  retry sending the same photo bytes or JSON, really offline (`context.setOffline`) then
  back online, the gallery checks (bad type, over 12 MB, a fake JPEG: nothing sent; a
  PNG over 4 MB sent as a JPEG under 4 MB; a small PNG sent unchanged), camera refused,
  allowed on the second ask, and missing, axe on every state in both themes, and 360×640,
  390×844, 430×932; the List states in `checkpoint1.spec.ts`; `tests/ui-photo.test.ts`.

**Checkpoint 4** (founder 2026-12-03, `docs/ui/UPDATES-04.md`): the app-opening screen and
How it works.

- **App-opening screen** (`IntroScreen.tsx`, `useIntro.ts`, `lib/ui/intro.ts`): only on a
  person's first visit, remembered as `bsproof.seen_intro` in localStorage (written as the
  screen starts); where localStorage is unavailable, in sessionStorage (once per session);
  where both are, in memory (once per page load). At least 2.4 s and until the fonts are
  ready, then Scan; no header, no menu, and no camera request until Scan appears. Until the
  flag is read the page is a blank surface (the server cannot know it). The animation plays
  once; with reduced motion nothing moves. Every visit starts light, so the dark version is
  reachable only once the theme can be known before the app opens (not decided). To see it
  again: delete `bsproof.seen_intro` (DevTools → Application → Local storage, or
  `localStorage.removeItem("bsproof.seen_intro")`), or open a private window.
- **Partner logo** (`PartnerLogo.tsx`): one file, `public/partner-logo.png`, and its alt
  text (`strings.partner`); only its width (110 px) is fixed. Partners swap both.
- **How it works** (`HowScreen.tsx`, `Panel.tsx`, `DraftNote.tsx`): the menu entry opens it
  from every screen with the header and is highlighted there (`aria-current="page"`); from
  Grades or an error screen it leaves the flow as "Back to scan" does. Header without the
  switch; "Scan a supplement" goes to Scan. The wording is the design's, verbatim, in
  `strings.how` (derived from `docs/GRADING.md`); panels "How the letter is made" and "What
  grades can't tell you yet" start open, and nothing is remembered.
- **Copies that are guarded** (`tests/ui-how.test.ts`): the certainty × size grid
  (`lib/ui/how.ts` `HOW_GRID`) must equal the signed matrix in `vocab/v3/rules.json`; the
  static facts (founder 2026-12-03: static rather than fetched) must match the committed
  export: the graded ingredients (`GRADED_TODAY` vs `gradedCatalog()`, the source of
  `GET /api/graded`), the vitamin D3 fracture example, and creatine HCl as not graded.
- **Tests:** `tests/e2e/checkpoint4.spec.ts` (first visit, its 2.4 s, no camera request
  while it shows, the reload, the session fallback, reduced motion, the menu entry from
  Scan, List, Grades and an error, the panels, the grid on screen vs `rules.json`, axe in
  both themes, 360/390/430 px); every other spec starts with the flag set
  (`playwright.config.ts`).

**Checkpoint 5** (founder 2026-12-06, `docs/ui/UPDATES-05.md`): the waiting list, and the
first PC layout.

- **Phone vs PC** (`lib/ui/waitlist.ts` `WIDE_QUERY`, `useWide.ts`): 1024 px wide and wider
  is PC (founder 2026-12-06; at 900, large phones held sideways would get it). It follows a
  resized window: narrowing on the PC page goes to Scan, otherwise the screen shown stays.
- **Availability:** `GET /api/waitlist` once on load. Only when it answers `true` do the
  Waiting List buttons show; `false`, an error or no answer while online hide them all (the PC
  card shows "closed"); no answer while offline counts as available. A join answering
  `waitlist_unavailable` hides them for the rest of the visit.
- **Buttons:** a floating lime pill 84 px from the top on Scan and List
  (`WaitlistButton.tsx`; the List's selectors start 44 px lower, at 148 px), and a second
  button under "Scan another supplement" on Grades. On a phone they open the pop-up; on PC
  they switch to the page (from Grades that leaves the flow as How it works does).
- **The form and its states** (`WaitlistForm.tsx`; answer → state in `lib/ui/waitlist.ts`,
  `tests/ui-waitlist.test.ts`): form, sending (field and button disabled, one request
  however often submitted), joined and already joined (both successes), invalid (the
  **API's** message: the 8 messages live only in `lib/waitlist/email.ts`), failed (502, any
  unexpected answer, or 20 s without one), offline (no answer), closed. The address stays
  after invalid, failed and offline and is never logged. No sentence promises an email or a
  removal (the removal line is the founder's, pending).
- **Pop-up** (`WaitlistDialog.tsx`): a modal dialog over a dim layer; the app behind is
  inert; focus goes to the title (not the field, which would raise the keyboard over Join),
  Tab stays inside, Escape, X and the dim layer close it, and focus returns to the button
  that opened it. It mounts fresh each time (reopening is empty).
- **Source tag:** `?source=qr|web|stand` (trimmed, lowercased, as the API does) is read once
  and sent with the join; anything else is not sent. Screens never change the URL.
- **PC page** (`WaitlistPage.tsx`): the first screen on PC (no opening screen there, and the
  first-visit flag is left unset); header with How it works, a theme toggle and Scan a
  supplement; the hero and the form card; three points; the partner footer. Its card's last
  button is "Scan a supplement". **The other screens on PC** are the phone screens in a
  centered 390 px column (`.app[data-column]`: its transform makes it the box every fixed
  layer is placed in) until PC screens are designed.
- **Title and description** (`strings.meta`): "BSProof · Supplement grades from the
  research", and a one-sentence description (the site is noindex: link previews only).
- **To see the closed state:** run the app without `SUPABASE_URL` /
  `SUPABASE_SERVICE_ROLE_KEY` (`npm run dev` with them removed from `.env.local`): no Waiting
  List button anywhere, and on a window 1024 px or wider the page says "The waiting list is
  closed".
- **Tests:** `tests/e2e/checkpoint5.spec.ts` (availability, every outcome, sending and
  double submit, the kept address, the source tag, focus/Escape/dim layer, PC: first screen,
  the column, the buttons switching to the page, the theme toggle, narrowing; axe in both
  themes). The `desktop-chromium` project now runs at 1000 px, just under PC, so every
  earlier spec still tests the phone screens; the PC tests set 1280 px themselves.

**Checkpoint 6** (founder 2026-12-06, `docs/ui/UPDATES-06.md`): Google sign-in, the account
menu, History, a past scan and deleting it. Server side: §6, §7.

- **Auth in the browser** (`lib/auth/browser.ts`, `components/useAuth.ts`): `@supabase/supabase-js`
  (loaded only on the client, on demand) keeps the session in localStorage and refreshes it.
  Sign-in is Google Identity Services' own button (`lib/auth/google.ts`, `SignIn.tsx`; pill,
  large, `outline` light / `filled_black` dark, as wide as its box up to 400 px), its ID token
  and a nonce (Google gets the SHA-256, Supabase the raw value) → `signInWithIdToken`. Google's
  script is loaded only when a sign-in view first shows. Needs `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; without them nobody can
  sign in, and a photo then shows the paused screen when the server requires sign-in.
- **Sign-in states:** waiting (after the button is pressed), cancelled (founder: the page has
  focus again for 1 s with no answer, or 2 min pass; a neutral note, not an error), failed and
  offline (the yellow alert), session ended (a neutral note in the next sign-in view).
- **The gate:** `GET /api/scan`'s `photo_sign_in_required` decides. Signed out, the shutter
  and the gallery button open the sign-in sheet (`SignInSheet.tsx`) and capture nothing;
  signing in closes it on Scan. A photo answered 401 `sign_in_required` (the session ended on
  the way) is kept, the sheet opens with "Your session ended…", and once signed in it is sent
  again; closing the sheet or choosing the List drops it. 503 `sign_in_unavailable` → the
  paused screen. Every scan carries the token when signed in.
- **Header:** the profile button opens the account drawer: person icon signed out, the lime
  tile with the email's initial signed in (`lib/ui/account.ts`).
- **Account drawer** (`AccountDrawer.tsx`): from the right. Signed out: the text, Google's
  button, the data sentence, nothing else. Signed in: the email, History, Settings (empty
  until designed), Log out (red, at the bottom; "Signing out…" disabled, then Scan, signed
  out; the session is revoked on Supabase). Panels slide over it with a back arrow.
- **History** (`HistoryPanel.tsx`, `lib/ui/history.ts`): loading, empty, failed, session
  ended (with Google's button), the list newest first ("6 Dec 2026, 11:42", "Photo scan ·
  Creatine, Vitamin D" / "List search · Vitamin D", ingredient names only, founder). The next
  20 load by themselves at the end of the list ("Try again" if that page fails). Opening an
  entry: 401 → session ended; 404 → it leaves the list; anything else → failed (founder).
- **Past scan** (`PastScan.tsx`): the saved answer on the Grades screen (the same components
  and display rules; nothing re-run), with a History back button and the "From your history"
  card on top ("These grades are as they were on [date]…") and "Delete this scan" at the bottom.
- **Delete** (`DeleteDialog` in `PastScan.tsx`): an alert dialog, focus on Keep it; the text
  mentions the photo only when there is one; deleting (both buttons disabled, Escape and the
  dim layer do nothing); deleted (404 counts) → History without it and "Scan deleted." for 3 s;
  failed → the yellow alert, the dialog stays; 401 → History's session-ended view.
- **"This scan isn't in your History."** on Grades: only for a person signed in when the scan
  was sent and an answer `history.saved: false` (not `signed_out`). A List search answered
  `session_ended` shows its Grades with the note, then the person is signed out (founder).
- **Overlays** (`useOverlay.ts`: the sheet, the drawer, the delete dialog): focus moves in,
  Tab stays inside (Google's iframe counts), Escape closes, the page behind is inert, focus
  returns to the opener. Known limit: Escape pressed inside Google's iframe is not seen.
- **Copy:** `strings.signIn`, `account`, `history`, `past`, `deleteScan`, verbatim from
  UPDATES-06; `tests/ui-account.test.ts` guards it (no email or notification promise, no
  account deletion, delete-all, search or filter, the data sentence once).
- **To see the states locally:** set the three `NEXT_PUBLIC_*` values and the server's
  `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` (`.env.example`; the Google client must list
  `http://localhost:3000` as an origin), run the 2026-12-06 SQL block, then `npm run dev`.
  Signed out: a fresh browser profile, or Log out. Session ended: in devtools, Application →
  Local Storage, delete the `sb-<project>-auth-token` entry while the tile still shows the
  initial, then take a photo (or open History). Delete failed: devtools Network → right-click
  a `DELETE /api/history/…` request → Block request URL, then delete again. Without any
  sign-in value set, photos need no sign-in (no gate, no account); `SCAN_REQUIRE_SIGN_IN=0`
  does the same when some are set.
- **Tests:** `tests/ui-account.test.ts` (initial, dates, lines, the note rule, answers, copy,
  the auth store with supabase-js faked) and `tests/e2e/checkpoint6.spec.ts`: no test switch
  in the app; the e2e build carries fake public values (`https://e2e-fake.supabase.co`, also
  in CI; build with them before `npm run test:e2e`, or this spec fails), and the tests fake
  Google's script, Supabase Auth and the API by `page.route`.
  Every item of the founder's list, focus traps, axe in both themes, the PC column.

**Checkpoint 7** (founder 2026-12-06, `docs/ui/UPDATES-07.md`, approved plan): the language
switch. The Lithuanian and Catalan text comes from the founder; none is machine-translated.

- **The switch** (`LanguageSwitch.tsx`): EN, LT, CA (capitals, as the brief writes them; the
  design files print "En"). In the menu above Light/Dark, and on PC in the waiting list header
  left of the theme toggle. A group labelled "Language" (a UI string); each button has its own
  `lang`, `aria-pressed` and its name in its own language (English, Lietuvių, Català). The
  codes and names are fixed in `lib/ui/lang.ts`; BSProof and the partner logo in
  `lib/ui/brand.ts`: never translated.
- **The text** (`lib/ui/strings/`): `en.ts` is complete and the source of truth; `lt.ts` and
  `ca.ts` have exactly its keys, each value the translation or `UNTRANSLATED` (the English
  beside it as a comment). `stringsFor(lang)` shows English for any `UNTRANSLATED` key, so
  nothing is ever blank or a raw key. Components read it with `useStrings()`
  (`components/useLang.ts`, a `useSyncExternalStore` store), so a choice re-renders in place:
  no reload, the screen, a typed email, the List's choices, a Grades answer and the open menu
  stay. `<html lang>` and the tab title follow; the page's own title and description (link
  previews) stay English, as the server cannot know the language. During Grading and inside
  the sheet, drawer and dialogs the switch is out of reach (no header), so nothing there can
  be lost.
- **Which language** (`lib/ui/lang.ts`): a stored choice; else `?lang=en|lt|ca` (first visit
  only, then stored like a choice; the address is left alone); else the first of the browser's
  languages whose primary subtag is en, lt or ca (`es-ES, ca` → ca; `en-US, lt` → en); else
  en. The browser's pick is not stored. Kept in `localStorage` `bsproof.lang`
  (`sessionStorage` where blocked; `lib/ui/storage.ts`, shared with the opening screen's flag),
  never in a cookie, never sent to the server or saved to the account; signing in or out does
  not change it.
- **Dates** (`lib/ui/history.ts`): English as designed ("6 Dec 2026, 11:42"; fixed months,
  as `en-GB` would write "Sept"); Lithuanian and Catalan from the browser's standard short form
  ("2026-12-06 11:42", "6 de des. del 2026, 11:42"). Numbers and grade letters never change.
- **Google's button** gets `locale` and is redrawn when the language changes.
- **API text stays English** (no backend change): the method flags, each grade's flags, the
  "Not graded" reason, the typed caveat, outcome names and the waiting list's invalid-address
  messages carry `lang="en"` so screen readers read them as English. Making them follow the
  language needs a backend change (founder's call; recommended: a code and parameters for every
  text, worded from the strings files; `docs/API.md` "Language").
- **Long text:** components grow instead of cutting. `overflow-wrap: break-word` on the body;
  the menu's theme buttons, the PC header and buttons have minimum heights and wrap; the PC
  card drops under the copy when both no longer fit; the sign-in sheet scrolls instead of
  squeezing its buttons. All font sizes are px, so a desktop browser's text-size setting does
  not enlarge the app (Android's font scale does); moving to rem would be a separate decision.
- **To see the three languages locally:** `npm run dev`, then the switch in the menu (or the
  PC header at 1024 px and wider); or open `http://localhost:3000/?lang=lt` (or `ca`) in a
  fresh profile; or set the browser's language to Lithuanian or Catalan and delete
  `bsproof.lang` in devtools (Application → Local Storage). Until the text arrives, lt and ca
  show English: the switch, `<html lang>` and History's dates show the change.
- **Tests:** `tests/ui-lang.test.ts` (lt and ca have exactly en's keys, matching function
  arguments, the fallback, the first-visit table, `?lang=`, storage, dates, and a TypeScript
  scan that no component has hard-coded text or reads `en.ts` directly) and
  `tests/e2e/checkpoint7.spec.ts` (the switch's labels, `lang` and `aria-pressed`; no reload,
  the menu stays open, state kept; remembered and never sent; the browser rule through the
  browser locale; `?lang=`; History dates; Google's `locale`; axe in both themes; and the
  long-text rule: test-side text 40% longer and Android's 200% font table at 320 px, checking
  nothing scrolls sideways, is cut, spills out of its box or overlaps). The shared network
  fakes moved to `tests/e2e/fakes.ts`.

### 1a. The typed body (API)

`POST /api/scan` also takes JSON `{source: "manual", ingredient, form, dose?, servings_per_day?}`
over the catalog `GET /api/scan` returns (derived on the server from `vocab/form.json`,
`lib/analyze/catalog.ts`). The form is required (a preselected salt would be a guess); the
dose is in **mg, g or mcg**, and **IU is refused** (its mass depends on the substance).
CFU-counted ingredients take no mass dose. Sanity ceilings live in `lib/analyze/manual-dose.ts`.

The answer is the same `ScanAnalysisV1`, with `source: "manual"`, an `input` block under
basis `user_input`, no label block, no read confidence, no quoted spans, and a standing
`typed_not_verified` caveat. Typed and photographed entries of the same tub produce
identical `product` blocks.

### 1b. MLM / direct-selling disclosure (API)

The company profile (`prompts/company.md`, `COMPANY_PROMPT_VERSION`) carries
`business_model`: `confirmed_mlm` | `suspected_mlm` | `no_evidence` | `unknown`, with a
basis and a confidence; `unknown` whenever the model is not sure. Only confirmed and
suspected become a disclosure; the decision and its wording are
`lib/analyze/business-model.ts` (`businessModelDisclosure`). It is never a legal judgement
and never a claim about the product.

### 1c. Literature disclosures (API)

`lib/analyze/literature-warnings.ts` (`prompts/literature_warnings.md`) asks, per ingredient
and form, about **funding & independence** and **publication bias**:
`concern` | `no_concern` | `unknown`. A concern needs a specific, named reason. Only
`concern` becomes a disclosure (`lib/analyze/literature-disclosures.ts`,
`literatureDisclosures`), and it never claims a result is wrong. It runs for every scan.

## 2. The one rule

**A model's recollection never becomes a measurement.** The app's model (DeepSeek by
default) reads the label, recalls the literature, fills interactions the curated table does
not cover, profiles the company and writes the two disclosures. The label read feeds
deterministic code. Everything else is returned under basis `model_prior` and must be shown
as "Model knowledge — unverified" (§11). Only an evidence run produces a grade (§4).

## 3. The scan pipeline

```
POST /api/scan  (multipart: one image ≤ 12 MB)  or  (JSON: {source:"manual", ingredient, form, dose?, servings_per_day?})
  ├─ 0  readLabel            lib/analyze/vision.ts, prompts/label.md         [MODEL vision]
  │  0′ validateManualInput  lib/analyze/scan.ts against the catalog        [exact]
  │
  │  analyzeFromLabel — ONE implementation of the rest for both paths
  ├─ 1  identity + dose      vocab.resolveIngredientForm, elementalDoseRangeMg
  │                          daily dose = per serving × servings/day when stated, else per serving + caveat
  ├─ 2  evidence grade       lib/analyze/grade-v3.ts lookup → "graded_draft" | "not_graded" (§4)
  │                          + per ingredient: ingredients[], one answer per active on the label (§4)
  ├─ 2b literature           lib/analyze/evidence-prior.ts                  [MODEL text]
  ├─ 4  form & mix           lib/analyze/compatibility.ts: vocab/compatibility.json (cited) + model fill-in   [MODEL text]
  ├─ 5  company              lib/analyze/company.ts: label + openFDA enforcement + model profile            [MODEL text]
  └─ 5b disclosures          lib/analyze/literature-warnings.ts                                            [MODEL text]
     + census                lib/analyze/census.ts: a Europe PMC count (never a score) and a demand-queue entry
```

Stages 2b, 4, 5 and 5b run in parallel after stage 1, and each degrades to `unavailable`
on its own error. **Time budget:** the route allows 60 s; the vision read takes 10–20 s;
the text calls get the rest minus a 4 s margin (max 25 s each), and are skipped with a
caveat below 6 s.

**Statuses:**
- `graded_draft`: a v3 draft export exists (§4).
- `not_graded`: a supported ingredient without one.
- `ingredient_not_supported`: outside the vocabulary; still gets 2b, 4, 5 and 5b.
- `not_a_supplement_label`, `label_unreadable`, `manual_input_invalid`.
- `analyzer_unavailable`: the photo path without a model key, or the kill switch (503).
- The route can also answer `payload_too_large` (413) and `bad_request` (400) before any
  analysis runs.

| Body | Needs a model key? | Refused when |
|---|---|---|
| multipart `image` | yes — 503 `analyzer_unavailable` without one | kill switch (`LABEL_ANALYZER_ENABLED=0`), no key, bad file |
| JSON `source:"manual"` | no — the model sections degrade to `unavailable` | kill switch, invalid input (400) |

`GET /api/scan` reports availability, `grading_active: true` with
`grading_status: "v3_draft"`, the basis legend (§8), the slim catalog and the manual body
shape. It never returns molar masses or formulae.

## 4. Evidence grading: evidence method v3, draft

Founder 2026-11-23: the app returns evidence method v3 grades before v3 is validated. They
are a draft, and every grade carries its warnings (`docs/V3.md` §13). The v14 score was
removed 2026-10-15. Evidence method v2 (`lib/analyze/grade-v2.ts`) stays built,
parity-pinned and **not called**; it is deleted only after v3 passes M5.

- **Where grades come from.** `python -m v3.export` writes `data/v3/grades/<ingredient>.json`
  from ONE run pinned in `vocab/v3/display.json` (`live.<ingredient>`). It is committed and
  traced into `/api/scan` (`next.config.ts`), and `tests/test_v3_export.py` fails if it is
  stale. A newer run replaces it only by changing the pin.
- **Stage 2** (`lib/analyze/scan.ts`). `gradeProductV3(ingredient, form)`
  (`lib/analyze/grade-v3.ts`) is a lookup with no grade maths: Python has already re-graded
  every grade for every form id.
  - An ingredient with an export ends in status `graded_draft`, with `evidence_v3`. Its
    fields: `method` (with its `flags`), `nodes`, `reviews`, and `outcomes[].records[]`.
  - Any other ingredient, or an unreadable export, ends in `not_graded` (fails closed).
  - An unknown form takes `<ingredient>_unspecified`, whose grades say the form is not
    assessed.
- **Per ingredient** (2026-12-02, UI checkpoint 2): `ingredients[]` answers every active on
  the label (one for a typed scan), each with its own status and grades; an entry is
  `graded_draft` only under the `GET /api/graded` rule (`countsAsGraded`). The label read
  (`label-v1.4`) names each active's vocabulary ids, which the scan checks again
  (`ingredientResults` in `lib/analyze/scan.ts`; `docs/API.md`).
- **What a screen must show:** §11.
- **Not yet:** no safety lane (M6), no claim field, no dose comparison (v3 extracts no
  trial doses yet), no user profile (every node is returned). `vocab/grades_live.json`
  (v2) stays empty.

## 5. The model boundary

`lib/analyze/llm.ts` is the **only** TypeScript file that calls a model API (enforced by
`python3 -m pipeline.invariants`): one stateless OpenAI-compatible request, temperature 0,
no tools. The JSON is extracted and validated against `schemas/*.json` (unknown top-level
keys dropped, wrong types fatal).

The provider is config: `DEEPSEEK_API_KEY`, `MODEL_API_URL` (default DeepSeek),
`LABEL_MODEL` (default `deepseek-flash`), `TEXT_MODEL` (default `deepseek-chat`). The label
read sends `thinking: {type: "disabled"}` to DeepSeek only, because its reasoning counts
against `max_tokens`. Verify a model id with the provider before setting it.

Each prompt has its own version constant and cache domain (CLAUDE.md invariant 3):
`LABEL_PROMPT_VERSION` (`vision.ts`), `COMPAT_PROMPT_VERSION`, `COMPANY_PROMPT_VERSION`,
`EVIDENCE_PRIOR_PROMPT_VERSION`, `LITERATURE_WARNINGS_PROMPT_VERSION`.

## 6. Scan-run history (optional)

> **To do on the live Supabase project before photo scans work (found 2026-12-20).** The
> live database was set up for the old site and lacks the 2026-12-06 block of
> `docs/scan-history.sql` (the `history_contract` column, the `not_kept` image status, the
> History index). Production also has `SCAN_HISTORY_REQUIRED=1` (left by the old site), so
> every signed-in photo scan answers 500 `scan_history_required_failed` ("Could not find the
> 'history_contract' column of 'scan_runs' in the schema cache") instead of its grades.
> Someone with Supabase access (the partners) runs, in SQL Editor → New query, that block
> (or the whole file: it is safe to re-run) followed by `notify pgrst, 'reload schema';`.
> No code change or redeploy is needed. Stopgap if that must wait: remove
> `SCAN_HISTORY_REQUIRED` on Vercel (scans then answer even when saving fails; History
> stays broken until the SQL is run). Delete this note once a signed-in photo scan shows
> Grades and appears in History.

Every accepted `POST /api/scan` is recorded when Supabase is configured
(`lib/scan-history/store.ts`, `docs/scan-history.sql`). A record holds the complete
response, the request facts (never image bytes in the row), the status, and the exact app
release (package version plus Vercel commit and deployment ids). A photo's original image
goes to a **private** Storage bucket (`scan-images`), with its path, size and SHA-256 in
the row.

`persistence.status` is `stored` / `unavailable` / `failed`. It is never `stored` unless
the write succeeded, and the image outcome is reported separately. Without Supabase, runs
answer normally with `unavailable`. `SCAN_HISTORY_REQUIRED=1` fails closed: 503 before any
model call when unconfigured, 500 when the write fails.

A signed-in scan (§7) is written with its owner (`user_id`, `user_email`, from the verified
token only). One that showed Grades (`graded_draft`, `not_graded`,
`ingredient_not_supported`) is also marked `history_contract` (the answer's schema version):
only marked rows are that person's **History**. A signed-in **error** run (any other status)
is recorded **without its owner and without its photo** (image status `not_kept`: MIME type
and size only; founder 2026-12-06), so everything kept under a person is in their History and
can be deleted there. The old app's rows (no marker) never appear. Reading back is only through `/api/history`
(`lib/scan-history/reader.ts`): every query filters on the verified owner and the marker (the
service key bypasses row level security, so that filter is the access control), only listed
columns are selected, a saved answer is rebuilt through `lib/scan-history/analysis-keys.ts`
(no `persistence`, no photo path or hash), and a photo leaves only as a signed link valid for
5 minutes. Nothing is ever re-run. Delete removes the photo, then the row; if the photo
cannot be deleted the row stays so it can be retried. Unverified against a real project.

## 7. Sign-in and the waitlist

**Sign-in (founder 2026-12-06):** only a **photo** scan needs it; the List (typed scans) and
everything else stay open to everyone; anyone with a Google account can sign in; History is
personal. Server side below; the browser side is checkpoint 6 (§1).

- The browser sends `Authorization: Bearer <Supabase access token>`.
  `lib/auth/server-auth.ts` checks it with Supabase Auth (`GET /auth/v1/user`), never by
  decoding it, and requires a Google identity read from server-controlled fields. The user id
  and email come only from that answer.
- `POST /api/scan`, photo: checked after the kill switch and before the body is read or any
  model is called. No token, or one Supabase rejects: 401 `sign_in_required`. Sign-in partly
  configured, or Supabase not answering: 503 `sign_in_unavailable` (fail closed).
  `SCAN_REQUIRE_SIGN_IN=0` turns the gate off (local development, tests); `1` forces it on.
  Unset: on, except on a deployment with none of the five sign-in values (`SUPABASE_URL`,
  `SUPABASE_SERVICE_ROLE_KEY`, the three `NEXT_PUBLIC_*`), where photos stay open and no
  sign-in is shown, as before sign-in existed (founder 2026-12-15: `main` merged before the
  accounts exist; setting the values later turns the gate on with no new release).
  `GET /api/scan` says which (`photo_sign_in_required`).
- `POST /api/scan`, typed: never refused for sign-in. A valid token saves the scan to that
  person's History; none, an ended session or an Auth outage still answers.
- Every scan answer says whether it went into History: `history {saved, reason?}`
  (`signed_out`, `session_ended`, `not_a_result`, `unavailable`, `failed`).
- A signed-in scan also upserts `scan_users` (first and last seen, a best-effort count).
- `GET /api/history`, `GET`/`DELETE /api/history/<id>`: §6, `docs/API.md` "History".
- The old `POST /api/scan/claim` was removed (2026-12-06): the owner is written with the run.
- Setup: `.env.example` (Google Cloud origins, the Supabase Google provider, the
  `NEXT_PUBLIC_*` vars) and the 2026-12-06 block of `docs/scan-history.sql`.
  `Referrer-Policy` is `strict-origin` (`vercel.json`): Google's sign-in button needs the
  site's origin; the path is never sent.

`POST /api/waitlist` (`lib/waitlist/`, `docs/waitlist.sql`) validates an email and inserts
it; `GET` says whether it is configured. Since checkpoint 5 (2026-12-06) the waiting list
form calls both (§1).

Every server store uses plain `fetch`; `@supabase/supabase-js` runs only in the browser
(checkpoint 6). Unverified against a real project.

## 8. Source ranking (the basis legend the API returns)

`BASIS_LEGEND` (`lib/analyze/scan.ts`), ranked:

1. **Evidence run**: graded by code from published systematic reviews read by two AI
   models, with quoted provenance (a v3 draft, §4).
2. **Public registry**: a dated public record (openFDA).
3. **Curated & cited**: `vocab/compatibility.json`, every entry citing an NIH ODS fact
   sheet or a position stand.
4. **As printed**: what the label says about itself.
5. **Typed by you**: entered by hand; nothing verified it.
6. **Model knowledge**: unverified, orientation only.

The company profile's recalls are cross-checked. A recall the model asserts is marked
`registry_corroborated: false` when openFDA holds nothing for that firm, and a recall the
model omits still appears from the registry.

## 9. Deliberately not done

- A scan never starts a pipeline run; an ingredient with no run gets a literature count
  and a demand-queue entry.
- No FDA warning-letter lookup (no API), no drug interactions, no per-user goals, no
  branded-product catalogue, no IU or CFU mass.
- No history beyond the signed-in person's own (no shared or public scans), and no photo
  link that outlives 5 minutes.

## 10. Files

```
app/layout.tsx, app/page.tsx, app/globals.css   the frontend shell (§1)
components/                    the screens (§1); lib/ui/strings/ (en, lt, ca), their text; lib/ui/lang.ts, the language;
                               lib/ui/brand.ts, the name and partner logo; lib/ui/grades.ts, the Grades view logic;
                               lib/ui/scan-answer.ts, which answer shows which screen; lib/ui/photo.ts, the photo checks;
                               lib/ui/how.ts, the How it works grid; lib/ui/intro.ts, the first-visit flag;
                               lib/ui/waitlist.ts, the PC breakpoint, the source tag, waiting list answer -> state;
                               lib/ui/account.ts + history.ts, the profile initial and History's lines
lib/auth/browser.ts, google.ts the browser session (supabase-js) and Google's sign-in script
app/api/scan/route.ts, app/api/graded/route.ts, app/api/history/ (list; [id]: one, delete), app/api/waitlist/route.ts
lib/analyze/graded.ts          what GET /api/graded lists
lib/analyze/scan.ts            the orchestrator, ScanAnalysisV1
lib/analyze/llm.ts             the one model boundary
lib/analyze/vision.ts          label prompt + contract
lib/analyze/evidence-prior.ts  literature orientation (stage 2b)
lib/analyze/compatibility.ts   curated table + model fill-in
lib/analyze/company.ts         label + openFDA + model profile
lib/analyze/literature-warnings.ts, literature-disclosures.ts, business-model.ts   disclosures
lib/analyze/catalog.ts, manual-dose.ts, vocab.ts, census.ts   catalog, units, dose conversion, census
lib/analyze/grade-v3.ts        v3 draft grades: a lookup into data/v3/grades/ (§4)
lib/analyze/grade-v2.ts        v2 product grade — built, not connected (§4)
lib/scan-history/store.ts (write), reader.ts + analysis-keys.ts + http.ts (History), lib/auth/server-auth.ts (who is calling), lib/waitlist/
prompts/{label,company,compatibility,evidence_prior,literature_warnings}.md + schemas/
vocab/compatibility.json, docs/scan-history.sql, docs/waitlist.sql
```

## 11. Display rules every future screen must keep

They live in `docs/API.md` ("The display rules every screen must keep"), next to the data
they govern: a letter with its parts, no data is not a bad grade, incomplete as "?" with
"at most X", draft method flags above v3 grades, the basis on every block, typed is not
read, the disclosures' wording.

## 12. Installable PWA

Removed with the frontend (2026-11-30): `app/manifest.ts` and the app icons. Rebuild only
on request.
