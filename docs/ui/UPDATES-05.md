# BSProof UI: checkpoint 5 (2026-12-06)

Scope: the **waiting list**: a floating "Waiting List" button, a pop-up on phones, a full-page
version on PC, and a second button on the Grades screen. Builds on `UPDATES-01.md` to
`UPDATES-04.md`; where they disagree, this file wins. The API doc stays the contract. **No backend
change** is part of this checkpoint (see section 6 for what the design assumes).

This is the first checkpoint with **two layouts**: phone and PC. Everything before it is phone only.

## 1. Files

| File | What it is |
|---|---|
| `docs/ui/UPDATES-05.md` | this file |
| `docs/ui/design/*.dc.html` (45 files) | design source. **Delete the 25 files from checkpoint 4 and use these.** The 25 old screens are unchanged except that the List content sits 44 px lower (room for the new button) and the Grades screen has the new button. 20 files are new (`waitlist-*`) |
| `docs/ui/UPDATES-01.md` to `-04.md`, `docs/ui/assets/` | unchanged |
| The waiting list API notes (`GET/POST /api/waitlist`) | the contract for section 5 |

Design files are a visual reference, not production code. All copy in them is final unless this
file says otherwise. Every file is the same component with different starting values, so the
state you want is in the file name: `waitlist-phone-<state>-<theme>`, `waitlist-pc-<state>-<theme>`.

## 2. The floating button (phone)

- Label exactly **Waiting List**. A lime (`#D9EF73`) pill, 44 px high, 14 px left and 18 px right
  padding, a small "person with a plus" icon (20 px) before the text, 15 px / 800, text
  `#10201A`, soft shadow. Same colors in light and dark.
- **Where:** horizontally centered, top edge **84 px** from the screen top, i.e. just under the
  header (the header ends at 72 px). Only on **Scan** and **List**, not on the other screens.
- **List screen:** the two selectors now start at **148 px** (they were at 104 px) so the button does
  not cover them. The camera frame on Scan did not move.
- It floats over the camera preview and does not move when the screen changes between Scan and List.
- If the waiting list is **unavailable** (section 5), the button is not shown anywhere.
- Opens the pop-up (section 3). While the pop-up or the menu is open the button is behind the dim
  layer.

## 3. The pop-up (phone)

Files: `waitlist-phone-form-*`, `-sending-`, `-invalid-`, `-joined-`, `-already-`, `-failed-`,
`-offline-`, `-unavailable-`.

- **Frame:** a dialog (`role="dialog"`, `aria-modal="true"`, labelled by its title) with 16 px side
  margins, **112 px** from the top, 24 px radius, 1 px `line` border, `surface` fill, 22 px top and
  20 px side padding, 16 px gaps. Behind it a full-screen dim layer (`rgba(8,16,13,0.6)`) that is
  also a button: tapping it closes the pop-up. A 44 px close button (X) at the top right.
  Escape closes it. Focus moves into the dialog when it opens, is kept inside, and returns to the
  button that opened it. Closing never loses anything the person has not submitted, except that
  reopening starts from an empty form.
- **Form state** (title **Join the waiting list**, 22 px / 800):
  - text: "Leave your email address to join the waiting list for BSProof." (15 px, `muted`);
  - a visible label **Email address** (13 px / 700, `muted`) tied to the field;
  - the field: 56 px high, 16 px radius, 2 px `muted` border, `field` fill, 16 px / 600,
    placeholder `name@example.com`. Use `type="text"` with `inputmode="email"`,
    `autocomplete="email"`, `autocapitalize="off"`, `spellcheck="false"` and `novalidate` on the
    form, so the **backend's message** is shown, not the browser's bubble;
  - the button: lime, 60 px high, 18 px radius, **Join the waiting list**;
  - small print (13 px, `muted`): "We save only your email address and the time you joined. We
    don't send a confirmation email."
  - Enter submits.
- **Sending:** the field and the button are disabled, the button reads **Joining…** and is at 60%
  opacity. Nothing else changes.
- **Invalid address:** the field border turns `#B58900`, `aria-invalid="true"`, and a yellow alert
  (`role="alert"`, the same yellow as the Grades warnings: `#FFE58A`, 1.5 px `#B58900` border, text
  `#2B2200`, warning triangle) shows the **message returned by the API**. The design shows
  "That address is missing an @." as one example; the API has 8 messages and **all of them come
  from the backend**, never write them in the frontend. Typing in the field clears the alert.
- **Joined:** title **You're on the list**, a 64 px lime circle with a check, and: "We saved your
  email address. We don't send a confirmation email, so there is nothing to look for in your
  inbox." Lime button **Done** closes the pop-up.
- **Already joined:** title **You're already on the list**, the same circle, text "This address is
  already on the list. You don't need to do anything else." Button **Done**. **This is a success,
  never an error**: no yellow, no warning.
- **Something failed** (the database refused the insert): the form stays, with the yellow alert
  "We couldn't save your address. Please try again in a moment." The typed address stays in the
  field.
- **No connection:** the form stays, with the yellow alert "No connection. Check your internet and
  try again." The typed address stays.
- **Unavailable:** title **The waiting list is closed**, text "We aren't taking sign-ups right now.
  Please check back later." and a **Done** button; no form. Normally this state is never seen on a
  phone, because the button is hidden (section 5). It exists for the case where the list closes
  while the pop-up is open.
- **Promise nothing the app does not do.** Do not write "check your inbox", "we'll email you" or
  "confirmation sent" anywhere. Do not add an unsubscribe or removal sentence: **it was removed on
  purpose** until we decide how removal works (section 7).

## 4. Grades screen

The lime **Scan another supplement** button stays. Below it, 12 px lower, a second button
**Waiting List**: secondary style (56 px high, 18 px radius, 2 px `ink` border, transparent, 16 px /
800). It opens the same pop-up (phone) or the waiting list page (PC). Hidden when the waiting list is
unavailable. See `grades-light` and `grades-dark`.

## 5. PC layout and the waiting list page

Files: `waitlist-pc-light`, `waitlist-pc-dark`, `-joined-`, `-invalid-`, `-unavailable-`, and
`waitlist-pc-app-view-light`.

- **The design is 1280 px wide.** It does not fix the breakpoint. **Propose one in your plan**
  (I expect something around 900 px wide and wider counting as "PC"). Below it, the phone layout.
- **On PC the waiting list page is the default screen** (the first thing a visitor sees), not Scan.
  On a phone, Scan stays the default. Say in your plan what the app-opening screen (checkpoint 4)
  does on PC; it was not designed for PC.
- **Page, 1120 px content width, centered, top to bottom:**
  1. **Header** (72 px, 24 px from the top): logo mark (44 px) and **BSProof** (24 px / 800) on the
     left. On the right: **How it works** (text button), a **theme toggle** labelled "Dark theme" /
     "Light theme" (outlined, 48 px), and the lime **Scan a supplement** button (48 px, 16 px
     radius). The theme toggle replaces the menu drawer's toggle on this page.
  2. **Hero**, 72 px below the header, two columns with an 80 px gap. Left: an "Early access" tag
     (small outlined pill), then the headline **Supplement grades, built from the research.**
     (56 px, 1.05 line height, 800, -1.2 px letter spacing), then: "BSProof reads a supplement label
     and grades each ingredient, for each effect and each group of people. Every grade comes from
     published systematic reviews and fixed rules, never from a model's opinion." (19 px), then
     "It is an early draft, supported by Lithuania BIO. Join the waiting list to hear when it opens
     to more people." (16 px, `muted`). Right: a 440 px card (28 px padding, 24 px radius, `field`
     fill, 1 px `line` border) with **the same form and the same states as the pop-up**, with no close
     button.
  3. **Three points** in a row, 80 px below the hero, 40 px gaps, each with a 2 px `ink` top rule:
     "01 Scan or choose", "02 A letter for each goal", "03 Honest about limits" (copy in the file).
  4. **Footer:** "Powered by" and the Lithuania BIO logo (110 px; on a `#F4F0E7` patch in dark mode),
     32 px from the bottom, loaded from the one asset file as before.
- **States** are the same as the phone pop-up but inside the card. Differences: after **Joined**,
  **Already joined** and **Unavailable**, the button reads **Scan a supplement** and goes to the app
  (there is no pop-up to close).
- **Scan a supplement** (header and card): leaves the page and shows the app.
- **The floating Waiting List button stays** in the app on PC (same pill, same place relative to
  the app column). On PC it does **not** open a pop-up: it **replaces the whole screen with the
  waiting list page**. The Grades button does the same.
- **PC app view is a placeholder.** The PC versions of Scan, List, Grades and the rest are **not
  designed yet**. Until they are, show the existing phone screens in a **centered 390 px column**
  (see `waitlist-pc-app-view-light`: the column has a 1 px `line` outline, the page color around it).
  Do not invent a PC layout for them. If this is hard to do cleanly, tell me in the plan.
- The page title, favicon and meta description are yours to propose; the design has none.

## 6. API usage (contract; the API notes win over this)

- **On load**, call `GET /api/waitlist` once. If `waitlist_available` is `true`, show the button and
  the form. If it is `false`, or the call fails in a way that is not "offline", hide the button, the
  Grades button and the form; the PC page shows the **Unavailable** state. If the call fails because
  the device is offline, treat the list as available (the person may reconnect before joining) and
  let the join attempt show **No connection** if it fails.
- **Join:** `POST /api/waitlist` with the address and, when present, the source tag. Map the
  outcomes: joined; already joined (success); invalid address (show the API's message); unavailable;
  database failure ("Something failed"); network error ("No connection"). Never show raw error
  text or status codes.
- **Source tag:** the page may carry `?source=qr`, `?source=web` or `?source=stand` and the frontend
  passes it through. Anything else is sent as nothing (the API stores it empty). The design shows
  no tag anywhere. Do not add one to the form.
- **What is stored:** the address, the tag and the time. No name, no IP. Do not add fields. Do not
  log the address in the browser console or in analytics.
- **No unsubscribe, no email.** The app sends nothing and has no way to remove an address; removal
  is by hand in the database. The design must (and does) not promise otherwise.

## 7. Known open points (do not decide them)

- **Removal / unsubscribe.** A line telling people how to be removed was in an earlier draft and
  was taken out on purpose. I will discuss the logic with you and then tell the designer what line
  to add. **Do not add any removal sentence.**
- **Breakpoint, PC app screens, PC app-opening screen**: see section 5.
- The "At most X" wording on cards, and the human-review wording, are still open from checkpoint 4.
- Language: English only for now; keep every string in the strings file (Lithuanian and Catalan
  later), including the waiting list's.
