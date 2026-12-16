import type { Category, Menu, MenuItem } from "./menu";
import type { Status } from "./orders";
import type { Text } from "./text";

/** Minutes after which a ticket needs attention. A cooked plate goes cold fastest. */
export type Waits = Readonly<
  Record<Exclude<Status, "served">, Readonly<{ soon: number; late: number }>>
>;

type Facts = { name: Text; tables: number; vatPercent: number; waits: Waits };

/** The restaurant as guests and kitchen know it. Everything in it is visible on the site. */
export type Content = Facts & { menu: Menu };

/** Versions only ever go up, also when the original is restored, so a newer one always wins. */
export type Published = { version: number; content: Content };

/** What the owner edits: the same, plus what is hidden from the site. */
export type DocumentItem = MenuItem & { hidden: boolean };
export type DocumentCategory = Omit<Category, "items"> & {
  hidden: boolean;
  items: readonly DocumentItem[];
};
export type ContentDocument = Facts & { menu: readonly DocumentCategory[] };

/** Hidden dishes and empty sections never leave the server. */
export function toContent({ menu, ...facts }: ContentDocument): Content {
  const visible = menu.filter((category) => !category.hidden).map(visiblePart);
  return { ...facts, menu: visible.filter((category) => category.items.length > 0) };
}

const visiblePart = ({ id, name, items }: DocumentCategory): Category => ({
  id,
  name,
  items: items
    .filter((item) => !item.hidden)
    .map(({ id, name, description, price, art, soldOut, options }) => ({
      id,
      name,
      description,
      price,
      art,
      soldOut,
      options,
    })),
});

export const tableNumbers = ({ tables }: Pick<Content, "tables">): number[] =>
  Array.from({ length: tables }, (_, i) => i + 1);
