/*
 * The account's initial on the profile button and the account row (docs/ui/UPDATES-06.md §3;
 * founder 2026-12-06): the email's first character when it is a letter (uppercased) or a
 * digit; otherwise the first letter or digit anywhere in the address; none (no email, or none
 * in it) -> null, and the person icon shows instead.
 */
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

export function initialOf(email: string | null | undefined): string | null {
  if (!email) return null;
  for (const ch of email) {
    if (LETTER_OR_DIGIT.test(ch)) return ch.toLocaleUpperCase("en");
  }
  return null;
}
