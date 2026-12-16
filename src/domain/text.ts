export type Locale = "en" | "ar";

/** A piece of content that exists in both languages. */
export type Text = Readonly<Record<Locale, string>>;

/**
 * One plain line. Control and text-direction characters could garble a ticket, and half of a
 * broken emoji cannot be stored.
 */
export function cleanText(text: string): string {
  return text
    .replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
