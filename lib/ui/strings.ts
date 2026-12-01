/*
 * Every UI string, in one place (docs/ui/UPDATES-01.md §3: English only for now;
 * Lithuanian and Catalan are planned). Components read text from here, never inline.
 */
export const strings = {
  appName: "BSProof",
  header: {
    openMenu: "Open menu",
    screenGroup: "Screen",
    scan: "Scan",
    list: "Graded supplements list",
    profile: "Profile (coming soon)",
  },
  menu: {
    label: "Menu",
    close: "Close menu",
    howItWorks: "How it works",
    appearance: "Appearance",
    light: "Light",
    dark: "Dark",
    poweredBy: "Powered by",
    partnerAlt: "Lithuania BIO",
  },
  scan: {
    preview: "Live camera preview",
    hint: "Fit the back label in the frame",
    taken: "Photo taken",
    shutter: "Take a picture",
    cameraNeeded: "Camera access is needed to scan",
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
    searching: "Searching…",
    loading: "Loading supplements…",
    failed: "Couldn't load the list. Tap to retry",
    empty: "No graded supplements yet",
  },
} as const;
