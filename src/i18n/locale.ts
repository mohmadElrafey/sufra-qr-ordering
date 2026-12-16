import type { Locale } from "@/domain/text";

export const LOCALE_COOKIE = "sufra_lang";

export const directionOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** A saved choice wins; otherwise the first of our two languages in the browser's order of preference. */
export function pickLocale(saved: string | undefined, acceptLanguage: string | null): Locale {
  if (saved === "ar" || saved === "en") return saved;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag = "", ...params] = entry.trim().toLowerCase().split(";");
      const q = params.find((p) => p.trim().startsWith("q="))?.split("=")[1];
      return { language: tag.split("-")[0], weight: q === undefined ? 1 : Number(q) || 0 };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .find((entry) => entry.language === "ar" || entry.language === "en");
  return preferred?.language === "ar" ? "ar" : "en";
}
