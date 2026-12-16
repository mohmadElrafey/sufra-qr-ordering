"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useTransition, type ReactNode } from "react";
import type { Locale, Text } from "@/domain/text";
import { dictionaryFor, formattersFor } from ".";
import { LOCALE_COOKIE } from "./locale";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  return useMemo(
    () => ({
      locale,
      t: dictionaryFor(locale),
      format: formattersFor(locale),
      pick: (text: Text) => text[locale],
    }),
    [locale],
  );
}

const YEAR = 60 * 60 * 24 * 365;

/** Saves the choice and re-renders from the server, which also updates lang, dir and the title. */
export function useSwitchLocale() {
  const router = useRouter();
  const locale = useContext(LocaleContext);
  const [pending, startTransition] = useTransition();
  const switchLocale = () => {
    const next: Locale = locale === "en" ? "ar" : "en";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${YEAR}; samesite=lax`;
    startTransition(() => router.refresh());
  };
  return { switchLocale, pending };
}
