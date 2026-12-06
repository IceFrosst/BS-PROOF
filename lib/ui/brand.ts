/*
 * Never translated (docs/ui/UPDATES-07.md §3): the app's name and the partner logo. The logo is
 * one file and its alt text (UPDATES-04 §2): partners swap it by replacing this file and its alt
 * text. Only its width (110 px) is fixed, in CSS.
 */
export const brand = {
  appName: "BSProof",
  partner: {
    src: "/partner-logo.png",
    alt: "Lithuania BIO",
  },
} as const;
