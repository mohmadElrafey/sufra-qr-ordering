/** Arabic keyboards type ٠ to ٩ (and Persian ones ۰ to ۹), which Number does not understand. */
const toLatin = (text: string) =>
  text.replace(/[٠-٩۰-۹]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 15));

/** NaN for anything that is not a plain whole number. */
export function parseWhole(text: string): number {
  const plain = toLatin(text.trim());
  return /^\d{1,7}$/.test(plain) ? Number(plain) : NaN;
}
