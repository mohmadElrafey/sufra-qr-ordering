import { getItem } from "@/domain/menu";
import type { Locale } from "@/domain/text";
import type { Dictionary } from "@/i18n";
import type { ApiError } from "@/shared/protocol";

export function errorText(error: ApiError, t: Dictionary, locale: Locale): string {
  if (error.code !== "sold_out") return t.errors[error.code];
  return t.soldOutError(
    new Intl.ListFormat(locale, { type: "conjunction" }).format(
      error.itemIds.map((id) => getItem(id).name[locale]),
    ),
  );
}
