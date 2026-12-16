import type { Locale } from "@/domain/text";
import { adminAr } from "@/i18n/admin-ar";
import { adminEn, type AdminDictionary } from "@/i18n/admin-en";
import { useI18n } from "@/i18n/provider";

const DICTIONARIES: Record<Locale, AdminDictionary> = { en: adminEn, ar: adminAr };

export const adminTextFor = (locale: Locale) => DICTIONARIES[locale];

/** Kept apart from the site's own texts, so that guests do not download the dashboard's. */
export const useAdminText = () => adminTextFor(useI18n().locale);
