/*
 * The interface in Lithuanian (docs/ui/UPDATES-07.md §3): exactly the keys of en.ts. Each value is
 * the Lithuanian text or UNTRANSLATED, which shows the English text (in the comment beside it).
 * Text comes from the founder; never machine-translated. Function strings keep their
 * parameters and may put them anywhere in the sentence.
 */
import type { en } from "./en";
import { UNTRANSLATED, type Translation } from "./translation";

export const lt: Translation<typeof en> = {
  header: {
    openMenu: UNTRANSLATED, // "Open menu"
    screenGroup: UNTRANSLATED, // "Screen"
    scan: UNTRANSLATED, // "Scan"
    list: UNTRANSLATED, // "Graded supplements list"
    profileOut: UNTRANSLATED, // "Account menu, signed out"
    profileIn: UNTRANSLATED, // "Account menu"
  },
  signIn: {
    title: UNTRANSLATED, // "Sign in to scan"
    body: UNTRANSLATED, // "Scanning a label photo needs a Google account. The list of graded supplements works without one."
    close: UNTRANSLATED, // "Close"
    toList: UNTRANSLATED, // "Choose from the list"
    waiting: UNTRANSLATED, // "Waiting for Google…"
    cancelled: UNTRANSLATED, // "Sign-in was cancelled. You can try again whenever you like."
    failed: UNTRANSLATED, // "Sign-in didn't work. Please try again."
    offline: UNTRANSLATED, // "No connection. Check your internet and try again."
    ended: UNTRANSLATED, // "Your session ended. Sign in again to continue."
    data: UNTRANSLATED, // "We store your Google account's email and an account id, and your scans, including photos, kept private to you."
  },
  account: {
    label: UNTRANSLATED, // "Account"
    title: UNTRANSLATED, // "Account"
    close: UNTRANSLATED, // "Close account menu"
    signedOutBody: UNTRANSLATED, // "Sign in to scan labels with your camera. The list of graded supplements works without an account."
    signedInAs: UNTRANSLATED, // "Signed in as"
    history: UNTRANSLATED, // "History"
    settings: UNTRANSLATED, // "Settings"
    back: UNTRANSLATED, // "Back to account menu"
    logOut: UNTRANSLATED, // "Log out"
    signingOut: UNTRANSLATED, // "Signing out…"
  },
  history: {
    title: UNTRANSLATED, // "History"
    photoScan: UNTRANSLATED, // "Photo scan"
    listSearch: UNTRANSLATED, // "List search"
    emptyTitle: UNTRANSLATED, // "No scans yet"
    emptyBody: UNTRANSLATED, // "Scans you make while signed in appear here."
    emptyAction: UNTRANSLATED, // "Scan a supplement"
    failedTitle: UNTRANSLATED, // "We couldn't load your history"
    failedBody: UNTRANSLATED, // "Check your connection and try again."
    retry: UNTRANSLATED, // "Try again"
    signedOutTitle: UNTRANSLATED, // "Sign in to see your history"
    deleted: UNTRANSLATED, // "Scan deleted."
    loading: UNTRANSLATED, // "Loading your history"
  },
  past: {
    back: UNTRANSLATED, // "History"
    details: UNTRANSLATED, // "Scan details"
    title: UNTRANSLATED, // "From your history"
    when: UNTRANSLATED, // "Date and time"
    kind: UNTRANSLATED, // "Type"
    ingredients: UNTRANSLATED, // "Ingredients"
    asOf: UNTRANSLATED, // (date ) => `These grades are as they were on ${date}. They may have changed since.`
    delete: UNTRANSLATED, // "Delete this scan"
    notSaved: UNTRANSLATED, // "This scan isn't in your History. The result is still shown here."
  },
  deleteScan: {
    title: UNTRANSLATED, // "Delete this scan?"
    withPhoto: UNTRANSLATED, // "This deletes the scan and its photo for good. You can't undo it."
    withoutPhoto: UNTRANSLATED, // "This deletes the scan for good. You can't undo it."
    confirm: UNTRANSLATED, // "Delete scan"
    deleting: UNTRANSLATED, // "Deleting…"
    keep: UNTRANSLATED, // "Keep it"
    keepLabel: UNTRANSLATED, // "Keep this scan"
    failed: UNTRANSLATED, // "We couldn't delete this scan. Please try again."
  },
  menu: {
    label: UNTRANSLATED, // "Menu"
    close: UNTRANSLATED, // "Close menu"
    howItWorks: UNTRANSLATED, // "How it works"
    appearance: UNTRANSLATED, // "Appearance"
    language: UNTRANSLATED, // "Language"
    light: UNTRANSLATED, // "Light"
    dark: UNTRANSLATED, // "Dark"
    poweredBy: UNTRANSLATED, // "Powered by"
  },
  intro: {
    label: UNTRANSLATED, // "Loading BSProof"
  },
  meta: {
    title: UNTRANSLATED, // "BSProof · Supplement grades from the research"
    description: UNTRANSLATED, // "BSProof reads a supplement label and grades each ingredient from published systematic reviews. An early draft: join the waiting list."
  },
  waitlist: {
    button: UNTRANSLATED, // "Waiting List"
    close: UNTRANSLATED, // "Close"
    title: UNTRANSLATED, // "Join the waiting list"
    text: UNTRANSLATED, // "Leave your email address to join the waiting list for BSProof."
    emailLabel: UNTRANSLATED, // "Email address"
    placeholder: UNTRANSLATED, // "name@example.com"
    join: UNTRANSLATED, // "Join the waiting list"
    joining: UNTRANSLATED, // "Joining…"
    smallPrint: UNTRANSLATED, // "We save only your email address and the time you joined. We don't send a confirmation email."
    joinedTitle: UNTRANSLATED, // "You're on the list"
    joinedText: UNTRANSLATED, // "We saved your email address. We don't send a confirmation email, so there is nothing to look for in your inbox."
    alreadyTitle: UNTRANSLATED, // "You're already on the list"
    alreadyText: UNTRANSLATED, // "This address is already on the list. You don't need to do anything else."
    closedTitle: UNTRANSLATED, // "The waiting list is closed"
    closedText: UNTRANSLATED, // "We aren't taking sign-ups right now. Please check back later."
    failed: UNTRANSLATED, // "We couldn't save your address. Please try again in a moment."
    offline: UNTRANSLATED, // "No connection. Check your internet and try again."
    done: UNTRANSLATED, // "Done"
  },
  waitlistPage: {
    nav: UNTRANSLATED, // "Main"
    howItWorks: UNTRANSLATED, // "How it works"
    darkTheme: UNTRANSLATED, // "Dark theme"
    lightTheme: UNTRANSLATED, // "Light theme"
    scan: UNTRANSLATED, // "Scan a supplement"
    earlyAccess: UNTRANSLATED, // "Early access"
    headline: UNTRANSLATED, // "Supplement grades, built from the research."
    lead: UNTRANSLATED, // "BSProof reads a supplement label and grades each ingredient, for each effect and each group of people. Every grade comes from published systematic reviews and fixed rules, never from a model's opinion."
    note: UNTRANSLATED, // "It is an early draft, supported by Lithuania BIO. Join the waiting list to hear when it opens to more people."
    card: UNTRANSLATED, // "Waiting list"
    about: UNTRANSLATED, // "About BSProof"
    points: [
      {
        n: UNTRANSLATED, // "01"
        title: UNTRANSLATED, // "Scan or choose"
        text: UNTRANSLATED, // "Photograph the back of a bottle, or pick a graded supplement from the list."
      },
      {
        n: UNTRANSLATED, // "02"
        title: UNTRANSLATED, // "A letter for each goal"
        text: UNTRANSLATED, // "Grades from A to F, for each effect and each group of people. A \"?\" means the evidence cannot say yet."
      },
      {
        n: UNTRANSLATED, // "03"
        title: UNTRANSLATED, // "Honest about limits"
        text: UNTRANSLATED, // "Grades are drafts, not medical advice, and they say nothing about whether a supplement is safe."
      },
    ],
  },
  scan: {
    preview: UNTRANSLATED, // "Live camera preview"
    hint: UNTRANSLATED, // "Fit the back label in the frame"
    shutter: UNTRANSLATED, // "Take a picture"
    gallery: UNTRANSLATED, // "Choose a photo from your gallery"
  },
  cameraDenied: {
    title: UNTRANSLATED, // "Camera access is needed"
    body: UNTRANSLATED, // "BSProof reads the label with your camera. Allow camera access in your browser settings and try again, or choose a photo from your gallery. You can also look up a graded supplement from the list."
    allow: UNTRANSLATED, // "Allow camera"
    blocked: UNTRANSLATED, // "Your browser is blocking the camera. Turn it on in the site settings (the icon next to the address), then tap Allow camera again."
    toList: UNTRANSLATED, // "Choose from the list"
  },
  list: {
    supplement: UNTRANSLATED, // "Supplement"
    supplementPlaceholder: UNTRANSLATED, // "Select supplement"
    supplementOptions: UNTRANSLATED, // "Supplement options"
    form: UNTRANSLATED, // "Form"
    formPlaceholder: UNTRANSLATED, // "Select form"
    formOptions: UNTRANSLATED, // "Form options"
    search: UNTRANSLATED, // "Search grades"
    chooseSupplement: UNTRANSLATED, // "Choose a supplement"
    chooseForm: UNTRANSLATED, // "Now choose its form"
    ready: UNTRANSLATED, // "Ready to search"
    loading: UNTRANSLATED, // "Loading supplements…"
    failedTitle: UNTRANSLATED, // "Couldn't load the list"
    failedBody: UNTRANSLATED, // "Check your internet connection and try again."
    failedAction: UNTRANSLATED, // "Try again"
    emptyTitle: UNTRANSLATED, // "No graded supplements yet"
    emptyBody: UNTRANSLATED, // "We are analysing more supplements. Check back soon, or scan a label."
    emptyAction: UNTRANSLATED, // "Scan a label"
  },
  grading: {
    status: UNTRANSLATED, // "Grading your supplement…"
  },
  errors: {
    tryAgain: UNTRANSLATED, // "Try again"
    toList: UNTRANSLATED, // "Choose from the list"
    toScan: UNTRANSLATED, // "Back to scan"
    notALabel: {
      title: UNTRANSLATED, // "That doesn't look like a supplement label"
      body: UNTRANSLATED, // "We couldn't find a Supplement Facts panel in your photo. Aim the camera at the back of the bottle, where the ingredients table is."
    },
    unreadable: {
      title: UNTRANSLATED, // "We couldn't read the label"
      body: UNTRANSLATED, // "The photo may be blurry, too dark or cut off. A few things help:"
      tips: [
        UNTRANSLATED, // "Good light, without glare"
        UNTRANSLATED, // "Phone steady and facing the label"
        UNTRANSLATED, // "The whole panel inside the frame"
      ],
    },
    rejected: {
      title: UNTRANSLATED, // "That photo can't be used"
      body: UNTRANSLATED, // "Photos can be PNG, JPEG, WebP or GIF, up to 12 MB. Try another one, or take a new photo."
    },
    paused: {
      title: UNTRANSLATED, // "Photo scanning is paused"
      body: UNTRANSLATED, // "We can't read labels right now. You can still look up any graded supplement from the list."
    },
    offline: {
      title: UNTRANSLATED, // "No connection"
      body: UNTRANSLATED, // "Check your internet connection and try again. Nothing was lost."
    },
    generic: {
      title: UNTRANSLATED, // "Something went wrong"
      body: UNTRANSLATED, // "We couldn't grade your supplement. It's on our side, not yours. Please try again in a moment."
    },
  },
  how: {
    title: UNTRANSLATED, // "How a grade is made"
    intro: UNTRANSLATED, // "Each letter answers one question: for this group of people, taking this form, does this ingredient change this outcome, by how much, and how sure are we?"
    draftLead: UNTRANSLATED, // "Draft grades, not validated."
    draftText: UNTRANSLATED, // "They are AI-assessed and no human has signed them yet."
    stepsTitle: UNTRANSLATED, // "From label to letter"
    steps: [
      {
        title: UNTRANSLATED, // "We read your label"
        body: UNTRANSLATED, // "An AI model reads the Supplement Facts panel and names the ingredient and its form. We check both against our own list. Nothing it says ever becomes part of a grade."
      },
      {
        title: UNTRANSLATED, // "We look up the grade"
        body: UNTRANSLATED, // "Grades are made in advance from published research, not at the moment you scan. If an ingredient has no grade yet, you see that instead of a guess."
      },
      {
        title: UNTRANSLATED, // "Two readers, one quote"
        body: UNTRANSLATED, // "Behind each grade are published systematic reviews. Two AI models each copy a review's result together with a word-for-word quote. A number is kept only when both copied the same one and the quote confirms it."
      },
      {
        title: UNTRANSLATED, // "Fixed rules choose the letter"
        body: UNTRANSLATED, // "Code, not a model, combines how big the effect is with how sure we are. That combination is the letter."
      },
    ],
    detailsTitle: UNTRANSLATED, // "The details"
    panels: {
      matrix: UNTRANSLATED, // "How the letter is made"
      letters: UNTRANSLATED, // "What the letters mean"
      cards: UNTRANSLATED, // "What you will see on a card"
      example: UNTRANSLATED, // "A worked example"
      limits: UNTRANSLATED, // "What grades can't tell you yet"
      honest: UNTRANSLATED, // "What keeps it honest"
    },
    matrix: {
      introBefore: UNTRANSLATED, // "Two things decide a letter: "
      howBig: UNTRANSLATED, // "how big"
      introMiddle: UNTRANSLATED, // " the effect is, and "
      howSure: UNTRANSLATED, // "how sure"
      introAfter: UNTRANSLATED, // " we are. Each combination gives one letter."
      gridLabel: UNTRANSLATED, // "Grid of letters. Rows: certainty from High to Very low. Columns: size of the effect from Large to Unclear."
      sizeHeading: UNTRANSLATED, // "Size of the effect"
      certaintyHeading: UNTRANSLATED, // "Certainty"
      certainty: {
        high: UNTRANSLATED, // "High"
        moderate: UNTRANSLATED, // "Moderate"
        low: UNTRANSLATED, // "Low"
        very_low: UNTRANSLATED, // "Very low"
      },
      size: {
        large: UNTRANSLATED, // "Large"
        small: UNTRANSLATED, // "Small"
        trivial: UNTRANSLATED, // "Trivial"
        null: UNTRANSLATED, // "None"
        uncertain: UNTRANSLATED, // "Unclear"
      },
      bigLead: UNTRANSLATED, // "How big:"
      bigText: UNTRANSLATED, // "the result is compared with the smallest change that would matter for that outcome (for example 1 kg of lean body mass)."
      sureLead: UNTRANSLATED, // "How sure:"
      sureText: UNTRANSLATED, // "the GRADE certainty. It starts high for randomised trials and goes down for risk of bias, inconsistent results, wide uncertainty, a different form or population than yours, and publication bias."
    },
    letterHidden: UNTRANSLATED, // "Grade "
    letters: [
      {
        letter: UNTRANSLATED, // "A"
        text: UNTRANSLATED, // "A large benefit, and we are fairly sure of it."
      },
      {
        letter: UNTRANSLATED, // "B"
        text: UNTRANSLATED, // "A smaller benefit, but we are fairly sure of it."
      },
      {
        letter: UNTRANSLATED, // "C"
        text: UNTRANSLATED, // "A smaller benefit we are moderately sure of, or a large one we are less sure of."
      },
      {
        letter: UNTRANSLATED, // "D"
        text: UNTRANSLATED, // "A small or trivial benefit, or a result with weak support."
      },
      {
        letter: UNTRANSLATED, // "F"
        text: UNTRANSLATED, // "We are fairly sure there is no meaningful benefit. An F is a finding, not a gap."
      },
      {
        letter: UNTRANSLATED, // "?"
        text: UNTRANSLATED, // "No letter: the evidence is too uncertain, or part of the rating could not be assessed."
      },
    ],
    lettersNote: UNTRANSLATED, // "Every group of people gets its own letter, so one ingredient can be an A for one group and a D for another."
    states: [
      {
        title: UNTRANSLATED, // "A letter, A to F"
        body: UNTRANSLATED, // "A complete grade. It always comes with its numbers: the effect, its 95% confidence interval, the trials and people behind it, and the certainty."
      },
      {
        title: UNTRANSLATED, // "? with a cautious letter"
        body: UNTRANSLATED, // "Part of the rating could not be assessed, for example risk of bias. The cautious letter is what the grade would become if every missing part counted against it. It is a pessimistic reading, not an upper limit."
      },
      {
        title: UNTRANSLATED, // "? with no letter"
        body: UNTRANSLATED, // "We have the numbers, but the evidence is too uncertain to give a letter for this group."
      },
      {
        title: UNTRANSLATED, // "No usable review"
        body: UNTRANSLATED, // "We found no review we could use for this group. That does not mean it does not work."
      },
      {
        title: UNTRANSLATED, // "Not graded"
        body: UNTRANSLATED, // "This product is not graded, and the card says why. For example, creatine HCl is a different molecule from the one most trials tested, so it can only be judged on its own trials."
      },
    ],
    example: {
      title: UNTRANSLATED, // "Vitamin D3, any fracture, older adults who are not deficient."
      rows: [
        {
          k: UNTRANSLATED, // "The review"
          v: UNTRANSLATED, // "7 trials, 71,899 people. Risk ratio 1.03, 95% CI 0.93 to 1.14."
        },
        {
          k: UNTRANSLATED, // "How big"
          v: UNTRANSLATED, // "Even the best case, about 7% fewer fractures, is less than half of the 25% change we count as meaningful. So: no benefit."
        },
        {
          k: UNTRANSLATED, // "How sure"
          v: UNTRANSLATED, // "High. The trials are large and mostly low risk of bias."
        },
      ],
      certaintyChip: UNTRANSLATED, // "High certainty"
      sizeChip: UNTRANSLATED, // "No benefit"
      letter: UNTRANSLATED, // "F"
      gradeLabel: UNTRANSLATED, // "Grade F"
      conclusion: UNTRANSLATED, // "We are fairly sure vitamin D does not prevent fractures in people who are not deficient. Example from the current draft data."
    },
    limitsLead: UNTRANSLATED, // "Draft grades."
    limitsText: UNTRANSLATED, // "Please read these limits before relying on a letter."
    limits: [
      {
        title: UNTRANSLATED, // "Not validated"
        body: UNTRANSLATED, // "The rules were tuned on creatine and vitamin D and have not yet been tested on ingredients they have not seen. All grades are AI-assessed and unsigned."
      },
      {
        title: UNTRANSLATED, // "Many grades are incomplete"
        body: UNTRANSLATED, // "Reviews often show risk of bias only in figures we cannot read reliably. That is why \"?\" is common."
      },
      {
        title: UNTRANSLATED, // "Your dose is ignored"
        body: UNTRANSLATED, // "A label with 1 g of creatine gets the same letter as one with 5 g."
      },
      {
        title: UNTRANSLATED, // "Not about safety"
        body: UNTRANSLATED, // "A letter says nothing about whether a product is safe, or how it interacts with other things you take."
      },
      {
        title: UNTRANSLATED, // "One review decides"
        body: UNTRANSLATED, // "The most suitable review sets the grade. Reviews that disagree are flagged, never averaged in."
      },
      {
        title: UNTRANSLATED, // "Few ingredients so far"
        body: UNTRANSLATED, // "Only creatine, vitamin D, vitamin C and omega-3 are graded today. More are being processed."
      },
    ],
    honest: [
      {
        title: UNTRANSLATED, // "Models read, code decides"
        body: UNTRANSLATED, // "No model ever writes a letter, a size or a certainty level."
      },
      {
        title: UNTRANSLATED, // "Two readers and a quote"
        body: UNTRANSLATED, // "If they disagree, the value becomes unknown. It is never averaged or replaced by the higher one."
      },
      {
        title: UNTRANSLATED, // "Unknown stays unknown"
        body: UNTRANSLATED, // "A missing piece makes a grade incomplete instead of being guessed."
      },
      {
        title: UNTRANSLATED, // "Reviews are never mixed"
        body: UNTRANSLATED, // "Each grade comes from one review. Reviews are not pooled with each other."
      },
      {
        title: UNTRANSLATED, // "Rules are signed first"
        body: UNTRANSLATED, // "Every rule is signed off before it is used, and the code refuses one that was changed."
      },
      {
        title: UNTRANSLATED, // "Reproducible"
        body: UNTRANSLATED, // "Each grade stores its inputs, so it can be regenerated exactly."
      },
    ],
    done: UNTRANSLATED, // "Scan a supplement"
  },
  grades: {
    label: UNTRANSLATED, // "Your grades"
    aboutPhoto: UNTRANSLATED, // "About your photo"
    aboutSelection: UNTRANSLATED, // "About your selection"
    photoAlt: UNTRANSLATED, // "Your photo of the label"
    fromLabel: UNTRANSLATED, // "Read from your label"
    yourInput: UNTRANSLATED, // "Your input"
    brand: UNTRANSLATED, // "Brand"
    actives: UNTRANSLATED, // "Active ingredients"
    amount: UNTRANSLATED, // "Amount per serving"
    servingSize: UNTRANSLATED, // "Serving size"
    servingsPerContainer: UNTRANSLATED, // "Servings per container"
    seals: UNTRANSLATED, // "Seals"
    claims: UNTRANSLATED, // "Claims"
    readConfidence: UNTRANSLATED, // "Read confidence"
    supplement: UNTRANSLATED, // "Supplement"
    form: UNTRANSLATED, // "Form"
    notPrinted: UNTRANSLATED, // "Not printed"
    nonePrinted: UNTRANSLATED, // "None printed"
    confidence: {
      high: UNTRANSLATED, // "High"
      medium: UNTRANSLATED, // "Medium"
      low: UNTRANSLATED, // "Low"
    },
    checkBottle: UNTRANSLATED, // "Check these against your bottle."
    notVerified: UNTRANSLATED, // "Chosen from the list, not read from a label, so your product was not verified."
    productTitle: UNTRANSLATED, // "Your Product Grade"
    productText: UNTRANSLATED, // "This feature is still in development. In here you would find the grade assigned to your product based on current literature and an analysis of your label."
    ingredients: UNTRANSLATED, // "Ingredients"
    notGradedTitle: UNTRANSLATED, // "Not graded yet"
    notGradedText: UNTRANSLATED, // "This ingredient or form hasn't been graded yet. We are analysing more supplements, so it may appear here in the future. Not being graded does not mean it doesn't work."
    again: UNTRANSLATED, // "Scan another supplement"
    previous: UNTRANSLATED, // "Previous card"
    next: UNTRANSLATED, // "Next card"
    counter: UNTRANSLATED, // (n , total ) => `${n} of ${total}`
    pile: UNTRANSLATED, // (title ) => `${title} grades`
  },
  card: {
    grade: UNTRANSLATED, // (letter ) => `Grade ${letter}`
    gradeSub: UNTRANSLATED, // "Draft grade for this effect and group"
    atMost: UNTRANSLATED, // (letter ) => `At most ${letter}`
    tooUncertain: UNTRANSLATED, // "May be too uncertain"
    couldNotAssess: UNTRANSLATED, // (parts ) => `Incomplete: could not assess ${parts}.`
    noLetter: UNTRANSLATED, // "No letter for this group"
    noLetterSub: UNTRANSLATED, // "The evidence does not support a letter for this group. This does not mean it does not work."
    noReview: UNTRANSLATED, // "No usable review"
    noReviewSub: UNTRANSLATED, // "Not graded for this group. This does not mean it does not work."
    notGraded: UNTRANSLATED, // "Not graded"
    notGradedSub: UNTRANSLATED, // "Not graded for this group."
    review: UNTRANSLATED, // "Waiting for review"
    reviewSub: UNTRANSLATED, // "A newer large trial disagrees with the review. Not graded until a person checks it."
    effect: UNTRANSLATED, // (what ) => `Effect (${what})`
    ci: UNTRANSLATED, // "95% CI"
    ciRange: UNTRANSLATED, // (low , high ) => `${low} to ${high}`
    trialsPeople: UNTRANSLATED, // "Trials · people"
    notReported: UNTRANSLATED, // "not reported"
    certainty: UNTRANSLATED, // "Certainty"
    certaintyLevel: {
      high: UNTRANSLATED, // "High"
      moderate: UNTRANSLATED, // "Moderate"
      low: UNTRANSLATED, // "Low"
      very_low: UNTRANSLATED, // "Very low"
    },
    notAssessed: UNTRANSLATED, // "Not assessed"
    draft: UNTRANSLATED, // "Draft grade."
    basis: UNTRANSLATED, // "Basis: evidence run"
  },
  group: {
    men: UNTRANSLATED, // "Men"
    women: UNTRANSLATED, // "Women"
    adults: UNTRANSLATED, // "Adults"
    children: UNTRANSLATED, // "Children"
    ageRange: UNTRANSLATED, // (low , high ) => `${low}–${high}`
    ageFrom: UNTRANSLATED, // (low ) => `${low}+`
    ageTo: UNTRANSLATED, // (high ) => `up to ${high}`
    resistance: UNTRANSLATED, // "resistance training"
    noResistance: UNTRANSLATED, // "no resistance training"
    deficient: UNTRANSLATED, // (ingredient ) => `low ${ingredient}`
    replete: UNTRANSLATED, // (ingredient ) => `enough ${ingredient}`
    condition: UNTRANSLATED, // "with a health condition"
    conditions: {
      adult_cardiovascular_disease: UNTRANSLATED, // "with heart or artery disease"
      adult_hypertriglyceridaemia: UNTRANSLATED, // "with high triglycerides"
      adult_hypertensive: UNTRANSLATED, // "with high blood pressure"
      adult_depression: UNTRANSLATED, // "with depression"
      adult_insomnia: UNTRANSLATED, // "with insomnia"
      adult_leg_cramps: UNTRANSLATED, // "with leg cramps"
      pregnancy_leg_cramps: UNTRANSLATED, // "pregnant, with leg cramps"
      adult_migraine: UNTRANSLATED, // "with migraine"
    },
  },
};
