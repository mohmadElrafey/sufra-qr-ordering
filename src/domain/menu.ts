import type { Art } from "./art";
import type { Text } from "./text";

export type Choice = { id: string; name: Text; price: number };

/** `one` is a required single choice (the first is the default); `many` is optional extras. */
export type OptionGroup = {
  id: string;
  kind: "one" | "many";
  name: Text;
  choices: readonly Choice[];
};

export type MenuItem = {
  id: string;
  name: Text;
  /** May be empty in both languages. */
  description: Text;
  price: number;
  art: Art;
  /** Whether a day starts without it. The kitchen can still switch it on or off. */
  soldOut: boolean;
  options: readonly OptionGroup[];
};

export type Category = { id: string; name: Text; items: readonly MenuItem[] };
export type Menu = readonly Category[];

export const allItems = (menu: Menu): MenuItem[] => menu.flatMap((c) => c.items);

export function findItem(menu: Menu, id: string): MenuItem | undefined {
  return allItems(menu).find((item) => item.id === id);
}

export function chosenOptions(item: MenuItem, choiceIds: readonly string[]): Choice[] {
  return item.options.flatMap((g) => g.choices).filter((c) => choiceIds.includes(c.id));
}

/** The nearest valid choices: unknown ones are dropped, a missing required one becomes the default. */
export function fitChoices(item: MenuItem, wanted: readonly string[]): string[] {
  return item.options.flatMap(({ kind, choices }) => {
    const chosen = choices.map((c) => c.id).filter((id) => wanted.includes(id));
    if (kind === "many") return chosen;
    return (chosen.length > 0 ? chosen : choices.map((c) => c.id)).slice(0, 1);
  });
}

/** What an item is ordered with if the guest touches nothing. */
export const defaultChoices = (item: MenuItem): string[] => fitChoices(item, []);
