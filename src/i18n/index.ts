import type { Locale } from "@/domain/text";
import { ar } from "./ar";
import { en, type Dictionary } from "./en";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, ar };

export const dictionaryFor = (locale: Locale): Dictionary => DICTIONARIES[locale];

/** Latin digits in both languages, so a price or a table number reads the same to everyone. */
const TAGS: Record<Locale, string> = { en: "en-EG", ar: "ar-EG-u-nu-latn" };

export function formattersFor(locale: Locale) {
  const tag = TAGS[locale];
  const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const exact = new Intl.NumberFormat(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const clock = new Intl.DateTimeFormat(tag, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Cairo",
  });
  const moment = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Cairo",
  });
  // The currency style of Intl differs between ICU versions ("EGP", "E£", extra direction marks),
  // which would make the server's text and the browser's text disagree. The figure comes from Intl,
  // the unit from the dictionary.
  const { currency } = DICTIONARIES[locale];
  const withUnit = (figure: string) =>
    locale === "ar" ? `${figure}\u00A0${currency}` : `${currency}\u00A0${figure}`;

  return {
    /** Menu prices are whole pounds and are shown without decimals. */
    price: (piastres: number) => withUnit(whole.format(piastres / 100)),
    /** Bills always show piastres. */
    amount: (piastres: number) => withUnit(exact.format(piastres / 100)),
    /** Just the figure, as on a printed menu. */
    figure: (piastres: number) => whole.format(piastres / 100),
    time: (at: number) => clock.format(at),
    moment: (at: number) => moment.format(at),
  };
}
