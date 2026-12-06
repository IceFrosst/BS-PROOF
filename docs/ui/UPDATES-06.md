# BSProof UI: checkpoint 6 (2026-12-06)

Scope: **Google sign-in, the account menu, and the history of a signed-in person's scans**, including
the past-scan screen and deleting one scan. Builds on `UPDATES-01.md` to `UPDATES-05.md`; where they
disagree, this file wins. The API doc and your own brief for the designer stay the contract.
**No backend change is asked for here**; if the design needs one, say so in your plan.

Phone only. On PC (1024 px and wider) every screen below shows inside the same centered 390 px column
as the other app screens; there is no PC layout in this checkpoint.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-06.md` | this file |
| `docs/ui/design/*.dc.html` (72 files) | design source. **Delete the 45 files from checkpoint 5 and use these.** The 45 old screens are unchanged except: the header's profile button is now live (section 3) and the Scan shutter and gallery buttons are gated (section 2). 27 files are new |
| `docs/ui/UPDATES-01.md` to `-05.md`, `docs/ui/assets/` | unchanged |

Design files are a visual reference, not production code. Every file is the same component with
different starting values; the state is in the file name. All copy in them is final unless this file
says otherwise.

## 2. Who needs to sign in, and when the prompt appears

- **Needs an account:** taking a photo or choosing one from the gallery. **Does not:** the List
  (choose a supplement and see its grades), How it works, the waiting list, the menu.
- **The prompt appears when the shutter or the gallery button is pressed** while signed out. Nothing
  is captured or chosen yet, so **no photo can be lost while signing in**. Opening Scan alone shows
  no prompt.
- After signing in the prompt closes and the person is back on Scan with the camera ready. Do **not**
  open the camera or the gallery by itself afterwards; they press the button again.
- **If the session ends later** (for example the API says it has expired during a scan, in History or
  while opening a past scan): show the same sign-in prompt, or the History signed-out view, with the
  line **Your session ended. Sign in again to continue.** If a photo had already been taken when
  that happened, keep it in memory and use it once the person has signed in again. Tell me in your plan
  how you will do that and what happens if it cannot be kept.

### The sign-in prompt (`signin-prompt-*`, and the state files)

A bottom sheet: `role="dialog"`, `aria-modal="true"`, labelled by its title; 28 px top radius, 1 px
`line` top border, `surface` fill, 22 px top / 20 px side / 28 px bottom padding, 16 px gaps; behind it
the dim layer `rgba(8,16,13,0.6)`, which is also a button that closes it. A 44 px close X at the top
right. Escape closes it. Focus moves into the sheet and returns to the pressed button afterwards.

Top to bottom:
1. Title **Sign in to scan** (24 px / 800).
2. "Scanning a label photo needs a Google account. The list of graded supplements works without one."
   (15 px, `muted`).
3. A status area (see below), then **Google's own "Sign in with Google" button**, full width.
4. A secondary button **Choose from the list** (56 px, 2 px `ink` border). It closes the sheet and opens
   the List. This is what makes the no-account path obvious.
5. Small print (13 px, `muted`): "We store your Google account's email and an account id, and your scans,
   including photos, kept private to you."

**The Google button.** The design draws it in Google's style so the layout is right (white with a 1 px
`#747775` border in light, `#131314` with a `#8E918F` border in dark, the four-color G, the text
"Sign in with Google", pill shape, 44 px high). **Do not copy that drawing.** Render Google's own button
(Google Identity Services) at full container width, in the light or dark variant to match the theme. Do
not restyle it, reword it or add an icon. If its minimum size differs, keep it at least 44 px high.

**States** (same layout; only the status area changes):

| State | File | What shows |
|---|---|---|
| Ready | `signin-prompt-light`, `-dark` | the Google button |
| Waiting for Google | `signin-waiting-light` | the button is replaced by a "Waiting for Google…" row with a small spinner (`role="status"`). No spinner animation with `prefers-reduced-motion` |
| Cancelled | `signin-cancelled-light` | a neutral note above the button (info icon, `field` fill, `line` border, not yellow): "Sign-in was cancelled. You can try again whenever you like." The button stays |
| Failed | `signin-failed-light` | the yellow alert (`#FFE58A`, 1.5 px `#B58900`, text `#2B2200`, warning triangle, `role="alert"`): "Sign-in didn't work. Please try again." The button stays |
| No connection | `signin-offline-light` | yellow alert: "No connection. Check your internet and try again." The button stays |
| Session ended | `signin-session-ended-light` | neutral note: "Your session ended. Sign in again to continue." The button stays |

Cancelled is **not** an error: no yellow. Never show raw error text or codes.

## 3. The profile button and the account menu

- **Header profile button** (48 px, 16 px radius, right side): signed out, the existing person icon; signed
  in, a **lime (`#D9EF73`) tile with the first letter of the account's email, uppercase** (18 px / 800,
  text `#10201A`). `aria-label` "Account menu, signed out" / "Account menu". It opens the account menu
  and closes the hamburger menu if it was open. See `scan-signed-in-light`.
- **The account menu is a drawer that slides in from the right** (the profile button is on the right; the
  hamburger drawer comes from the left): 300 px wide, full height, 28 px radius on its left side,
  `surface` fill, 24 px top and 20 px side padding, 16 px gaps, dim layer behind it that closes it.
  `nav` with `aria-label="Account"`. Title **Account** (22 px / 800) and a 44 px close X. Escape closes
  it. Focus moves in and returns to the profile button.
- **Signed out** (`account-signed-out-*`): "Sign in to scan labels with your camera. The list of graded
  supplements works without an account." (15 px, `muted`), the Google button and the same status area as
  in section 2, then the small print about what is stored. **Nothing else**: no History, Settings or Log
  out.
- **Signed in** (`account-signed-in-*`): an account row (44 px lime circle with the initial, "Signed in as"
  12 px `muted`, the email 15 px / 700, one line with an ellipsis); then two entries styled like the
  "How it works" entry, **History** and **Settings** (56 px, 17 px / 700, chevron, a 1 px `line` rule
  above each); then, pinned to the bottom, **Log out**.
- **Log out** is the only red-looking control: 56 px, 16 px radius, 2 px border, transparent fill, text and
  border `#B3261E` in light and `#FF8A80` in dark (both pass contrast on their backgrounds). While
  signing out (`account-signing-out-light`) it is disabled, reads **Signing out…** and is at 60%
  opacity. After it finishes the drawer closes and the person is on Scan, signed out. Red is used for
  nothing else except the delete controls in section 5.
- **History and Settings slide over the drawer** from the right (0.25 s, no motion with reduced motion),
  covering it fully. Each has a 44 px **back arrow** at the top left and a title (22 px / 800). The back
  arrow returns to the drawer. These panels are part of the drawer: the dim layer, Escape and the close
  behavior stay as above.
- **Settings is empty for now**: the arrow and the title **Settings** only (`settings-light`).
- The hamburger menu is unchanged (How it works, theme toggle, Powered by).

## 4. History (`history-*`)

- **What it holds:** every scan made **while signed in**, both photo scans and List searches. Scans
  made while signed out are never added later. It is private to the person.
- **List:** newest first. Each entry is a button (min 72 px high, 16 px radius, `field` fill, 1 px `line`
  border, 12 px padding) with a 40 px round icon (camera for a photo scan, magnifier for a List search),
  the **date and time** (15 px / 800, for example "6 Dec 2026, 11:42"), a second line (13 px, `muted`)
  "Photo scan · Creatine, Vitamin D" or "List search · Vitamin D3", and a chevron. Show the local time.
  Entries in the files are samples. If a list is long, it scrolls inside the panel (leave room at the
  bottom for the toast).
- **States:**
  - Opening shows **loading** (`history-loading-light`): three pulsing 72 px placeholders;
  - **Empty** (`history-empty-light`): icon, **No scans yet**, "Scans you make while signed in appear
    here.", lime button **Scan a supplement** (closes the drawer, goes to Scan);
  - **Failed to load** (`history-failed-light`): icon, **We couldn't load your history**, "Check your
    connection and try again.", lime button **Try again**;
  - **Session ended** (`history-session-ended-light`): **Sign in to see your history**, the neutral note
    "Your session ended. Sign in again to continue." and the Google button;
  - **Scan deleted** (`history-deleted-light`): back in the list with a toast at the bottom, "Scan
    deleted." (`role="status"`, `ink` fill, `surface` text, 3 s). The deleted entry is gone from the list.
    The file shows the toast over a full list for layout only.
- No "delete everything", no search, no filters, no grade preview on the entries in this round.

## 5. A past scan (`past-scan-*`) and deleting it

- Opening an entry shows **the Grades screen as it was saved**, with the same cards and the same display
  rules as Grades (a letter always with its parts, "no data" never looks like a bad grade, the draft banner
  stays). The photo scan shows the photo in "About your photo"; a List search has no photo section
  content, as on Grades today. Use the **saved** grades, not today's.
- **Extra at the top of the scroll area, above the usual content:**
  1. a **History** back button (arrow + text, 44 px high) that returns to the History panel (open the
     account drawer on History);
  2. a card **From your history** (20 px radius, `field` fill, 1 px `line` border, 16 / 18 px padding):
     rows **Date and time**, **Type** (Photo scan / List search), **Ingredients**, then the line "These
     grades are as they were on [date]. They may have changed since." (13 px, `muted`; the date is the
     date part only, for example "6 Dec 2026").
- **Bottom of the screen:** the existing **Scan another supplement** and **Waiting List** buttons stay,
  then a **Delete this scan** button: 56 px, 18 px radius, 2 px border, transparent, trash icon, text and
  border in the red from section 3.
- **Confirmation** (`past-delete-confirm-light`): a dialog (`role="alertdialog"`, `aria-modal`, labelled by
  its title) 16 px from the sides and 240 px from the top, same style as the waiting list pop-up, over the
  dim layer (which closes it). Title **Delete this scan?**; text "This deletes the scan and its photo for
  good. You can't undo it." (for a List search without a photo: "This deletes the scan for good. You can't
  undo it."); a **Delete scan** button (60 px, 18 px radius, filled `#B3261E` with `#FFFFFF` text in light,
  `#FF8A80` with `#10201A` in dark); a secondary **Keep it** button. **Focus starts on Keep it.**
- **Deleting** (`past-deleting-light`): both buttons disabled, the button reads **Deleting…**, 60%
  opacity; the dim layer does nothing.
- **Deleted:** close the dialog, go to the History panel with the toast from section 4.
- **Couldn't delete** (`past-delete-failed-light`): the dialog stays, with the yellow alert "We couldn't
  delete this scan. Please try again." above the buttons; **Delete scan** is available again.
- Deleting removes the scan and its photo for good. Never describe it as anything softer.

## 6. A scan that couldn't be saved to History (`grades-not-saved-light`)

For a **signed-in** person whose scan finished but could not be saved: show the normal Grades screen
with, at the very top of the scroll area, a small neutral note (info icon, `field` fill, `line` border,
13 px / 600): "This scan isn't in your History. The result is still shown here." Not yellow, not an
error. Do not show it to signed-out people (they have no History).

## 7. What we say about data

Only this, in these words, and only where the design shows it (sign-in prompt, signed-out account menu):
"We store your Google account's email and an account id, and your scans, including photos, kept
private to you." **Do not** promise emails or notifications, and **do not add any account-deletion
sentence or button**; that wording comes later.

## 8. Accessibility (all three overlays: sheet, drawer and dialog)

Focus moves into the overlay when it opens, stays inside, and returns to the control that opened it when it
closes; Escape closes the sheet and the drawer, and closes the delete dialog the same as **Keep it**
(except while deleting). Everything behind an open overlay is inert. All icon-only buttons have a label.
Touch targets are at least 44 px. Spinners and slide animations stop with `prefers-reduced-motion`.

## 9. Known open points (do not decide them)

- **Account deletion wording and any "delete all history"**: later.
- **Settings contents**: empty on purpose.
- **Grade preview on history entries**: not in this round.
- **"At most X"** card wording, **human-review** wording, **removal from the waiting list**, the
  **breakpoint**/PC choices from checkpoint 5: still as in `UPDATES-04.md` and `UPDATES-05.md`.
- English only; every string, including all of the above, goes in the strings file.
