import { useLive } from "@/client/live-context";
import { findItem } from "@/domain/menu";
import { useI18n } from "@/i18n/provider";
import type { ApiError } from "@/shared/protocol";

export function useErrorText() {
  const { t, locale } = useI18n();
  const { menu } = useLive().content;
  return (error: ApiError): string => {
    if (error.code !== "sold_out") return t.errors[error.code];
    const names = error.itemIds.flatMap((id) => findItem(menu, id)?.name[locale] ?? []);
    return t.soldOutError(new Intl.ListFormat(locale, { type: "conjunction" }).format(names));
  };
}
