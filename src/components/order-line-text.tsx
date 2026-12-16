import type { Text } from "@/domain/text";
import { useI18n } from "@/i18n/provider";

/** Chosen options in words. A default such as "regular size" is worth saying too. */
export function useOptionText() {
  const { pick } = useI18n();
  return (options: readonly Text[]) => options.map(pick).join(pick({ en: ", ", ar: "، " }));
}
