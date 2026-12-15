/*
 * Every UI string in English (docs/ui/UPDATES-01.md §3; UPDATES-07 §3): the source of truth.
 * lt.ts and ca.ts have the same keys; index.ts gives each language with English for any key not
 * yet translated. Components read text through useStrings() (components/useLang.ts), never
 * from this file and never inline. Not here because never translated: the name BSProof and the
 * partner logo (lib/ui/brand.ts), the language codes and names (lib/ui/lang.ts).
 * Text that comes from the API (grade flags, method flags, caveats, labels) is shown as the
 * API sends it and never copied here.
 */
export const en = {
  header: {
    openMenu: "Open menu",
    screenGroup: "Screen",
    scan: "Scan",
    list: "Graded supplements list",
    profileOut: "Account menu, signed out",
    profileIn: "Account menu",
  },
  /* Checkpoint 6 (docs/ui/UPDATES-06.md, founder 2026-12-06): sign-in, account, History. */
  signIn: {
    title: "Sign in to scan",
    body: "Scanning a label photo needs a Google account. The list of graded supplements works without one.",
    close: "Close",
    toList: "Choose from the list",
    waiting: "Waiting for Google…",
    cancelled: "Sign-in was cancelled. You can try again whenever you like.",
    failed: "Sign-in didn't work. Please try again.",
    offline: "No connection. Check your internet and try again.",
    ended: "Your session ended. Sign in again to continue.",
    /* UPDATES-06 §7: only this, only where the design shows it. */
    data: "We store your Google account's email and an account id, and your scans, including photos, kept private to you.",
  },
  account: {
    label: "Account",
    title: "Account",
    close: "Close account menu",
    signedOutBody: "Sign in to scan labels with your camera. The list of graded supplements works without an account.",
    signedInAs: "Signed in as",
    history: "History",
    settings: "Settings",
    back: "Back to account menu",
    logOut: "Log out",
    signingOut: "Signing out…",
  },
  history: {
    title: "History",
    photoScan: "Photo scan",
    listSearch: "List search",
    emptyTitle: "No scans yet",
    emptyBody: "Scans you make while signed in appear here.",
    emptyAction: "Scan a supplement",
    failedTitle: "We couldn't load your history",
    failedBody: "Check your connection and try again.",
    retry: "Try again",
    signedOutTitle: "Sign in to see your history",
    deleted: "Scan deleted.",
    loading: "Loading your history",
  },
  past: {
    back: "History",
    details: "Scan details",
    title: "From your history",
    when: "Date and time",
    kind: "Type",
    ingredients: "Ingredients",
    asOf: (date: string) => `These grades are as they were on ${date}. They may have changed since.`,
    delete: "Delete this scan",
    notSaved: "This scan isn't in your History. The result is still shown here.",
  },
  deleteScan: {
    title: "Delete this scan?",
    withPhoto: "This deletes the scan and its photo for good. You can't undo it.",
    withoutPhoto: "This deletes the scan for good. You can't undo it.",
    confirm: "Delete scan",
    deleting: "Deleting…",
    keep: "Keep it",
    keepLabel: "Keep this scan",
    failed: "We couldn't delete this scan. Please try again.",
  },
  menu: {
    label: "Menu",
    close: "Close menu",
    howItWorks: "How it works",
    appearance: "Appearance",
    // The language switch's group label (UPDATES-07 §2); the buttons' names are in lib/ui/lang.ts.
    language: "Language",
    light: "Light",
    dark: "Dark",
    poweredBy: "Powered by",
  },
  /* The app-opening screen, first visit only (docs/ui/UPDATES-04.md §2). */
  intro: {
    label: "Loading BSProof",
  },
  /* The page's title and description (founder 2026-12-06; the site is noindex, so the
   * description shows only in link previews). */
  meta: {
    title: "BSProof · Supplement grades from the research",
    description:
      "BSProof reads a supplement label and grades each ingredient from published systematic reviews. An early draft: join the waiting list.",
  },
  /*
   * The waiting list (docs/ui/UPDATES-05.md §2-5). Promise nothing the app does not do: no
   * "check your inbox", no "we'll email you", and no removal sentence until the founder gives
   * one (§7). The invalid-address messages come from the API, never from here.
   */
  waitlist: {
    button: "Waiting List",
    close: "Close",
    title: "Join the waiting list",
    text: "Leave your email address to join the waiting list for BSProof.",
    emailLabel: "Email address",
    placeholder: "name@example.com",
    join: "Join the waiting list",
    joining: "Joining…",
    smallPrint: "We save only your email address and the time you joined. We don't send a confirmation email.",
    joinedTitle: "You're on the list",
    joinedText: "We saved your email address. We don't send a confirmation email, so there is nothing to look for in your inbox.",
    alreadyTitle: "You're already on the list",
    alreadyText: "This address is already on the list. You don't need to do anything else.",
    closedTitle: "The waiting list is closed",
    closedText: "We aren't taking sign-ups right now. Please check back later.",
    failed: "We couldn't save your address. Please try again in a moment.",
    offline: "No connection. Check your internet and try again.",
    done: "Done",
  },
  /* The PC waiting list page (UPDATES-05 §5). Copy as designed (founder 2026-12-06). */
  waitlistPage: {
    nav: "Main",
    howItWorks: "How it works",
    darkTheme: "Dark theme",
    lightTheme: "Light theme",
    scan: "Scan a supplement",
    earlyAccess: "Early access",
    headline: "Supplement grades, built from the research.",
    lead: "BSProof reads a supplement label and grades each ingredient, for each effect and each group of people. Every grade comes from published systematic reviews and fixed rules, never from a model's opinion.",
    note: "It is an early draft, supported by Lithuania BIO. Join the waiting list to hear when it opens to more people.",
    card: "Waiting list",
    about: "About BSProof",
    points: [
      { n: "01", title: "Scan or choose", text: "Photograph the back of a bottle, or pick a graded supplement from the list." },
      {
        n: "02",
        title: "A letter for each goal",
        text: 'Grades from A to F, for each effect and each group of people. A "?" means the evidence cannot say yet.',
      },
      {
        n: "03",
        title: "Honest about limits",
        text: "Grades are drafts, not medical advice, and they say nothing about whether a supplement is safe.",
      },
    ],
  },
  scan: {
    preview: "Live camera preview",
    hint: "Fit the back label in the frame",
    shutter: "Take a picture",
    gallery: "Choose a photo from your gallery",
  },
  /* The camera is refused or missing (docs/ui/UPDATES-03.md §4). */
  cameraDenied: {
    title: "Camera access is needed",
    body: "BSProof reads the label with your camera. Allow camera access in your browser settings and try again, or choose a photo from your gallery. You can also look up a graded supplement from the list.",
    allow: "Allow camera",
    // Founder 2026-12-02: shown when the browser refuses again without asking.
    blocked: "Your browser is blocking the camera. Turn it on in the site settings (the icon next to the address), then tap Allow camera again.",
    toList: "Choose from the list",
  },
  list: {
    supplement: "Supplement",
    supplementPlaceholder: "Select supplement",
    supplementOptions: "Supplement options",
    form: "Form",
    formPlaceholder: "Select form",
    formOptions: "Form options",
    search: "Search grades",
    chooseSupplement: "Choose a supplement",
    chooseForm: "Now choose its form",
    ready: "Ready to search",
    loading: "Loading supplements…",
    // The List's failed and empty states (UPDATES-03 §5).
    failedTitle: "Couldn't load the list",
    failedBody: "Check your internet connection and try again.",
    failedAction: "Try again",
    emptyTitle: "No graded supplements yet",
    emptyBody: "We are analysing more supplements. Check back soon, or scan a label.",
    emptyAction: "Scan a label",
  },
  grading: {
    status: "Grading your supplement…",
  },
  /* The six error screens (docs/ui/UPDATES-03.md §3); which answer shows which: lib/ui/scan-answer.ts. */
  errors: {
    tryAgain: "Try again",
    toList: "Choose from the list",
    toScan: "Back to scan",
    notALabel: {
      title: "That doesn't look like a supplement label",
      body: "We couldn't find a Supplement Facts panel in your photo. Aim the camera at the back of the bottle, where the ingredients table is.",
    },
    unreadable: {
      title: "We couldn't read the label",
      body: "The photo may be blurry, too dark or cut off. A few things help:",
      tips: ["Good light, without glare", "Phone steady and facing the label", "The whole panel inside the frame"],
    },
    rejected: {
      title: "That photo can't be used",
      body: "Photos can be PNG, JPEG, WebP or GIF, up to 12 MB. Try another one, or take a new photo.",
    },
    paused: {
      title: "Photo scanning is paused",
      body: "We can't read labels right now. You can still look up any graded supplement from the list.",
    },
    offline: {
      title: "No connection",
      body: "Check your internet connection and try again. Nothing was lost.",
    },
    generic: {
      title: "Something went wrong",
      body: "We couldn't grade your supplement. It's on our side, not yours. Please try again in a moment.",
    },
  },
  /*
   * The How it works screen (docs/ui/UPDATES-04.md §3). Wording verbatim from the design files;
   * it is derived from docs/GRADING.md. The letters of the grid are data, in lib/ui/how.ts
   * (HOW_GRID, checked against vocab/v3/rules.json by tests/ui-how.test.ts).
   */
  how: {
    title: "How a grade is made",
    intro:
      "Each letter answers one question: for this group of people, taking this form, does this ingredient change this outcome, by how much, and how sure are we?",
    draftLead: "Draft grades, not validated.",
    draftText: "They are AI-assessed and no human has signed them yet.",
    stepsTitle: "From label to letter",
    steps: [
      {
        title: "We read your label",
        body: "An AI model reads the Supplement Facts panel and names the ingredient and its form. We check both against our own list. Nothing it says ever becomes part of a grade.",
      },
      {
        title: "We look up the grade",
        body: "Grades are made in advance from published research, not at the moment you scan. If an ingredient has no grade yet, you see that instead of a guess.",
      },
      {
        title: "Two readers, one quote",
        body: "Behind each grade are published systematic reviews. Two AI models each copy a review's result together with a word-for-word quote. A number is kept only when both copied the same one and the quote confirms it.",
      },
      {
        title: "Fixed rules choose the letter",
        body: "Code, not a model, combines how big the effect is with how sure we are. That combination is the letter.",
      },
    ],
    detailsTitle: "The details",
    panels: {
      matrix: "How the letter is made",
      letters: "What the letters mean",
      cards: "What you will see on a card",
      example: "A worked example",
      limits: "What grades can't tell you yet",
      honest: "What keeps it honest",
    },
    matrix: {
      introBefore: "Two things decide a letter: ",
      howBig: "how big",
      introMiddle: " the effect is, and ",
      howSure: "how sure",
      introAfter: " we are. Each combination gives one letter.",
      gridLabel: "Grid of letters. Rows: certainty from High to Very low. Columns: size of the effect from Large to Unclear.",
      sizeHeading: "Size of the effect",
      certaintyHeading: "Certainty",
      certainty: { high: "High", moderate: "Moderate", low: "Low", very_low: "Very low" },
      size: { large: "Large", small: "Small", trivial: "Trivial", null: "None", uncertain: "Unclear" },
      bigLead: "How big:",
      bigText: "the result is compared with the smallest change that would matter for that outcome (for example 1 kg of lean body mass).",
      sureLead: "How sure:",
      sureText:
        "the GRADE certainty. It starts high for randomised trials and goes down for risk of bias, inconsistent results, wide uncertainty, a different form or population than yours, and publication bias.",
    },
    letterHidden: "Grade ",
    letters: [
      { letter: "A", text: "A large benefit, and we are fairly sure of it." },
      { letter: "B", text: "A smaller benefit, but we are fairly sure of it." },
      { letter: "C", text: "A smaller benefit we are moderately sure of, or a large one we are less sure of." },
      { letter: "D", text: "A small or trivial benefit, or a result with weak support." },
      { letter: "F", text: "We are fairly sure there is no meaningful benefit. An F is a finding, not a gap." },
      { letter: "?", text: "No letter: the evidence is too uncertain, or part of the rating could not be assessed." },
    ],
    lettersNote: "Every group of people gets its own letter, so one ingredient can be an A for one group and a D for another.",
    states: [
      {
        title: "A letter, A to F",
        body: "A complete grade. It always comes with its numbers: the effect, its 95% confidence interval, the trials and people behind it, and the certainty.",
      },
      {
        title: "? with a cautious letter",
        body: "Part of the rating could not be assessed, for example risk of bias. The cautious letter is what the grade would become if every missing part counted against it. It is a pessimistic reading, not an upper limit.",
      },
      { title: "? with no letter", body: "We have the numbers, but the evidence is too uncertain to give a letter for this group." },
      { title: "No usable review", body: "We found no review we could use for this group. That does not mean it does not work." },
      {
        // Stale fact: creatine HCl is form rule b (no_evidence) in the pinned creatine run
        // 20261123_035741 (data/v3/grades/creatine.json); guarded by tests/ui-how.test.ts.
        title: "Not graded",
        body: "This product is not graded, and the card says why. For example, creatine HCl is a different molecule from the one most trials tested, so it can only be judged on its own trials.",
      },
    ],
    /*
     * Stale fact: the worked example is the record vitamin_d3_cholecalciferol / fracture_any /
     * older_replete of the pinned vitamin D run 20261123_053157 (data/v3/grades/vitamin_d.json);
     * guarded by tests/ui-how.test.ts.
     */
    example: {
      title: "Vitamin D3, any fracture, older adults who are not deficient.",
      rows: [
        { k: "The review", v: "7 trials, 71,899 people. Risk ratio 1.03, 95% CI 0.93 to 1.14." },
        {
          k: "How big",
          v: "Even the best case, about 7% fewer fractures, is less than half of the 25% change we count as meaningful. So: no benefit.",
        },
        { k: "How sure", v: "High. The trials are large and mostly low risk of bias." },
      ],
      certaintyChip: "High certainty",
      sizeChip: "No benefit",
      letter: "F",
      gradeLabel: "Grade F",
      conclusion: "We are fairly sure vitamin D does not prevent fractures in people who are not deficient. Example from the current draft data.",
    },
    limitsLead: "Draft grades.",
    limitsText: "Please read these limits before relying on a letter.",
    limits: [
      {
        title: "Not validated",
        body: "The rules were tuned on creatine and vitamin D and have not yet been tested on ingredients they have not seen. All grades are AI-assessed and unsigned.",
      },
      {
        title: "Many grades are incomplete",
        body: 'Reviews often show risk of bias only in figures we cannot read reliably. That is why "?" is common.',
      },
      { title: "Your dose is ignored", body: "A label with 1 g of creatine gets the same letter as one with 5 g." },
      {
        title: "Not about safety",
        body: "A letter says nothing about whether a product is safe, or how it interacts with other things you take.",
      },
      {
        title: "One review decides",
        body: "The most suitable review sets the grade. Reviews that disagree are flagged, never averaged in.",
      },
      {
        // Stale fact: the graded ingredients of the pinned runs (GRADED_TODAY in lib/ui/how.ts,
        // checked against GET /api/graded's source by tests/ui-how.test.ts).
        title: "Few ingredients so far",
        body: "Only creatine, vitamin D, vitamin C and omega-3 are graded today. More are being processed.",
      },
    ],
    honest: [
      { title: "Models read, code decides", body: "No model ever writes a letter, a size or a certainty level." },
      {
        title: "Two readers and a quote",
        body: "If they disagree, the value becomes unknown. It is never averaged or replaced by the higher one.",
      },
      { title: "Unknown stays unknown", body: "A missing piece makes a grade incomplete instead of being guessed." },
      { title: "Reviews are never mixed", body: "Each grade comes from one review. Reviews are not pooled with each other." },
      {
        title: "Rules are signed first",
        body: "Every rule is signed off before it is used, and the code refuses one that was changed.",
      },
      { title: "Reproducible", body: "Each grade stores its inputs, so it can be regenerated exactly." },
    ],
    done: "Scan a supplement",
  },
  grades: {
    label: "Your grades",
    aboutPhoto: "About your photo",
    aboutSelection: "About your selection",
    photoAlt: "Your photo of the label",
    fromLabel: "Read from your label",
    yourInput: "Your input",
    brand: "Brand",
    actives: "Active ingredients",
    amount: "Amount per serving",
    servingSize: "Serving size",
    servingsPerContainer: "Servings per container",
    seals: "Seals",
    claims: "Claims",
    readConfidence: "Read confidence",
    supplement: "Supplement",
    form: "Form",
    notPrinted: "Not printed",
    nonePrinted: "None printed",
    confidence: { high: "High", medium: "Medium", low: "Low" },
    checkBottle: "Check these against your bottle.",
    notVerified: "Chosen from the list, not read from a label, so your product was not verified.",
    productTitle: "Your Product Grade",
    productText:
      "This feature is still in development. In here you would find the grade assigned to your product based on current literature and an analysis of your label.",
    ingredients: "Ingredients",
    notGradedTitle: "Not graded yet",
    notGradedText:
      "This ingredient or form hasn't been graded yet. We are analysing more supplements, so it may appear here in the future. Not being graded does not mean it doesn't work.",
    again: "Scan another supplement",
    previous: "Previous card",
    next: "Next card",
    counter: (n: number, total: number) => `${n} of ${total}`,
    pile: (title: string) => `${title} grades`,
  },
  card: {
    grade: (letter: string) => `Grade ${letter}`,
    gradeSub: "Draft grade for this effect and group",
    atMost: (letter: string) => `At most ${letter}`,
    tooUncertain: "May be too uncertain",
    couldNotAssess: (parts: string) => `Incomplete: could not assess ${parts}.`,
    // A complete record without a letter (very low certainty, or a result from another group).
    noLetter: "No letter for this group",
    noLetterSub: "The evidence does not support a letter for this group. This does not mean it does not work.",
    noReview: "No usable review",
    noReviewSub: "Not graded for this group. This does not mean it does not work.",
    notGraded: "Not graded",
    notGradedSub: "Not graded for this group.",
    // human_review: none exist today; provisional wording, waiting for the founder (UPDATES-02 §7).
    review: "Waiting for review",
    reviewSub: "A newer large trial disagrees with the review. Not graded until a person checks it.",
    effect: (what: string) => `Effect (${what})`,
    ci: "95% CI",
    ciRange: (low: string, high: string) => `${low} to ${high}`,
    trialsPeople: "Trials · people",
    notReported: "not reported",
    certainty: "Certainty",
    certaintyLevel: { high: "High", moderate: "Moderate", low: "Low", very_low: "Very low" } as Record<string, string>,
    notAssessed: "Not assessed",
    draft: "Draft grade.",
    basis: "Basis: evidence run",
  },
  group: {
    men: "Men",
    women: "Women",
    adults: "Adults",
    children: "Children",
    ageRange: (low: number, high: number) => `${low}–${high}`,
    ageFrom: (low: number) => `${low}+`,
    ageTo: (high: number) => `up to ${high}`,
    resistance: "resistance training",
    noResistance: "no resistance training",
    deficient: (ingredient: string) => `low ${ingredient}`,
    replete: (ingredient: string) => `enough ${ingredient}`,
    condition: "with a health condition",
    /** A group defined by one condition, by its node id (vocab/v3/nodes.json); others say `condition`. */
    conditions: {
      adult_cardiovascular_disease: "with heart or artery disease",
      adult_hypertriglyceridaemia: "with high triglycerides",
      adult_hypertensive: "with high blood pressure",
      adult_depression: "with depression",
      adult_insomnia: "with insomnia",
      adult_leg_cramps: "with leg cramps",
      pregnancy_leg_cramps: "pregnant, with leg cramps",
      adult_migraine: "with migraine",
    },
  },
} as const;
