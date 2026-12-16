import { chosenOptions, getItem } from "@/domain/menu";
import type { DraftLine } from "@/domain/orders";
import { useI18n } from "@/i18n/provider";

/** The chosen options of a line in words. A default such as "regular size" is worth saying too. */
export function useOptionText() {
  const { pick } = useI18n();
  return (line: DraftLine) =>
    chosenOptions(getItem(line.itemId), line.choices)
      .map((c) => pick(c.name))
      .join(pick({ en: ", ", ar: "، " }));
}
