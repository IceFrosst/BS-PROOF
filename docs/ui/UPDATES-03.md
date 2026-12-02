# BSProof UI: checkpoint 3 (2026-12-02)

Scope: the **gallery option** on Scan, all **error states**, the **camera-denied** state and the
**List loading / failed / empty** states. Builds on `UPDATES-01.md` and `UPDATES-02.md`. Where they
disagree, this file wins. The API doc stays the contract. **No backend change is required** by this
checkpoint, only checks that the existing answers are mapped to the right screens.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-03.md` | this file |
| `docs/ui/design/*.dc.html` (21 files) | design source. **Delete the 8 files from checkpoint 2 and use these**: Scan changed (gallery button) and 13 new states were added |
| `docs/ui/UPDATES-01.md`, `UPDATES-02.md`, `docs/ui/assets/` | unchanged |

Design files are a visual reference, not production code (they need the editor's runtime, which is
not included). All 21 share one template and differ only in default screen, theme and state. All
data in them is sample data. Names: `scan-*`, `list-*`, `loading-*`, `grades-*`, `error-*`,
`camera-denied-*`. Dark versions exist only for some states (`error-unavailable`, `camera-denied`,
`list-failed`); the others follow the same tokens and must work in dark too.

## 2. Gallery option (Scan screen)

- A round **56 px** button, picture icon, `aria-label` "Choose a photo from your gallery", placed
  to the **right** of the shutter: 48 px from the right edge, vertically centered on the shutter.
  Fill = `surface`, icon = `ink`, 1 px `line` border, same shadow as the header buttons.
- It opens the device's image picker (`<input type="file" accept="image/png,image/jpeg,image/webp,image/gif">`,
  without `capture`). The chosen image follows **exactly the same flow** as a camera photo:
  Grading, then Grades, "About your photo" shows it.
- It stays **enabled when the camera is denied or unavailable** (section 4).
- **Check on the device before sending:** type must be PNG, JPEG, WebP or GIF and size at most
  12 MB. If not, go straight to the "photo can't be used" screen without calling the API. Also make
  sure photos taken with the camera stay under 12 MB (resize or re-encode if needed; tell me what
  you chose).

## 3. Error screens

Layout (all six share it): header with menu and profile buttons only (no Scan/List switch); content
centered in the free space: 104 px circle (`field` fill, 1 px `line` border) with an outline icon, then
title (26 px, 800), then explanation (16 px, line height 1.55, `muted`), optionally a tips card;
buttons stacked at the bottom, 24 px side padding: primary (lime `#D9EF73`, text `#10201A`, 60 px
high, 18 px radius, 17 px / 800) and optional secondary (transparent, 2 px `ink` border, 56 px).
No red: these are not scary. Icons: `file-x` (label problems), `wifi-off` (offline), `triangle-alert`
(everything else); see the design files for the exact paths.

| Screen | Icon | Title | Explanation | Primary | Secondary |
|---|---|---|---|---|---|
| not a label | file-x | That doesn't look like a supplement label | We couldn't find a Supplement Facts panel in your photo. Aim the camera at the back of the bottle, where the ingredients table is. | Try again | Choose from the list |
| unreadable | file-x | We couldn't read the label | The photo may be blurry, too dark or cut off. A few things help: (tips card: "Good light, without glare" / "Phone steady and facing the label" / "The whole panel inside the frame") | Try again | Choose from the list |
| photo rejected | file-x | That photo can't be used | Photos can be PNG, JPEG, WebP or GIF, up to 12 MB. Try another one, or take a new photo. | Try again | Choose from the list |
| scanning paused | triangle-alert | Photo scanning is paused | We can't read labels right now. You can still look up any graded supplement from the list. | Choose from the list | Try again |
| offline | wifi-off | No connection | Check your internet connection and try again. Nothing was lost. | Try again | (none) |
| generic | triangle-alert | Something went wrong | We couldn't grade your supplement. It's on our side, not yours. Please try again in a moment. | Try again | Back to scan |

### Which API answer shows which screen

| API answer | Screen |
|---|---|
| 200 `not_a_supplement_label` | not a label |
| 200 `label_unreadable` | unreadable |
| 415 `bad_request` (image type), 413 `payload_too_large` / `bad_request` for an **image** over 12 MB | photo rejected (normally caught on the device first, section 2) |
| 503 `analyzer_unavailable` | scanning paused |
| request fails with no response (network error, timeout) | offline |
| 500 `analyzer_failed`, 400 `manual_input_invalid`, other 400 `bad_request`, 413 for a **typed** body, 503/500 `scan_history_required_*`, any unknown answer | generic |

`ingredient_not_supported` and `not_graded` are **not errors**: they appear on the Grades screen as
the "Not graded yet" notice (checkpoint 2). A typed scan from the List never shows "not a label",
"unreadable" or "photo rejected". If a state is missing from this table, **ask me**.

### Behavior of the buttons

- **Try again on a label/photo problem** (not a label, unreadable, photo rejected): back to the
  Scan screen (camera).
- **Try again on offline, generic and scanning paused:** **repeat the same request** with the same
  photo or selection (keep it in memory), through the Grading screen again (at least 2 s).
  Do not make the user take the photo again.
- **Choose from the list:** go to the List screen. **Back to scan:** go to Scan.
- Leaving an error screen clears it.

## 4. Camera denied or unavailable (Scan screen)

Shown when the camera permission is refused or no camera exists. The camera preview, the scan frame
and the hint are not shown; the screen background is `surface`. In the free area (24 px side
padding, from 150 px below the top): 104 px circle with a camera-off icon, title "Camera access is
needed", text "BSProof reads the label with your camera. Allow camera access in your browser
settings and try again, or choose a photo from your gallery. You can also look up a graded
supplement from the list.", primary button **Allow camera** (asks for the camera again; if the
browser will not ask again, the button does nothing useful, so tell me what you suggest), secondary
**Choose from the list**. The shutter stays visible but **disabled** (40 % opacity, `ink` border).
The **gallery button stays enabled**. The header is unchanged.

## 5. List states

| State | What shows |
|---|---|
| loading | two skeleton fields (pulsing, no motion with `prefers-reduced-motion`), hint "Loading supplements…", search button disabled |
| failed | centered message with a triangle-alert circle (88 px): "Couldn't load the list" / "Check your internet connection and try again." and a primary **Try again** (loads again); no hint, search disabled |
| empty | centered message with a list-icon circle: "No graded supplements yet" / "We are analysing more supplements. Check back soon, or scan a label." and a primary **Scan a label** (goes to Scan); no hint, search disabled |
| ready | as in checkpoint 1 |

An empty list is a valid 200 answer from `GET /api/graded`; a failed request is the failed state.

## 6. Not in this checkpoint (ask me, do not invent)

- `human_review` records: I will give you the wording separately.
- "How it works" content, the app-opening Loading screen, profile, other languages (keep strings in
  one place), dose and population selectors.
- Browser back, refresh and deep links on Grades and on the error screens.
- Showing the `queue` block (ungraded requests queued for a future run).
