"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useTransition, type ReactNode } from "react";
import type { Locale, Text } from "@/domain/text";
import { dictionaryFor, formattersFor } from ".";
import { LOCALE_COOKIE } from "./locale";

const createI18n = (locale: Locale) => ({
  locale,
  t: dictionaryFor(locale),
  format: formattersFor(locale),
  pick: (text: Text) => text[locale],
});

const I18nContext = createContext<ReturnType<typeof createI18n> | null>(null);

/** Formatters of Intl are slow to create, so the whole page shares one set. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const i18n = useMemo(() => createI18n(locale), [locale]);
  return <I18nContext value={i18n}>{children}</I18nContext>;
}

export function useI18n() {
  const i18n = useContext(I18nContext);
  if (!i18n) throw new Error("useI18n needs a LocaleProvider");
  return i18n;
}

const YEAR = 60 * 60 * 24 * 365;

/** Saves the choice and re-renders from the server, which also updates lang, dir and the title. */
export function useSwitchLocale() {
  const router = useRouter();
  const { locale } = useI18n();
  const [pending, startTransition] = useTransition();
  const switchLocale = () => {
    const next: Locale = locale === "en" ? "ar" : "en";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${YEAR}; samesite=lax`;
    startTransition(() => router.refresh());
  };
  return { switchLocale, pending };
}
