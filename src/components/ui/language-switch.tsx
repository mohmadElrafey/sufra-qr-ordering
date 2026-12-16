"use client";

import { useI18n, useSwitchLocale } from "@/i18n/provider";

export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { t, locale } = useI18n();
  const { switchLocale, pending } = useSwitchLocale();
  return (
    <button
      type="button"
      onClick={switchLocale}
      disabled={pending}
      lang={locale === "en" ? "ar" : "en"}
      aria-label={t.app.switchLanguage}
      className={`min-h-11 rounded-lg px-3 font-semibold hover:underline disabled:opacity-60 ${className}`}
    >
      {t.app.otherLanguage}
    </button>
  );
}
