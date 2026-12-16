import type { ContentDocument, DocumentCategory, DocumentItem } from "./content";

/**
 * The owner's edits. Each takes the newest document, so an edit made on an older copy still changes
 * only what it is about.
 */
export type Edit = (document: ContentDocument) => ContentDocument;

type WithId = { id: string };

const replaceIn = <T extends WithId>(list: readonly T[], id: string, change: (entry: T) => T) =>
  list.map((entry) => (entry.id === id ? change(entry) : entry));

const without = <T extends WithId>(list: readonly T[], id: string) =>
  list.filter((entry) => entry.id !== id);

/** Stays as it is at either end of the list. */
export function moveIn<T extends WithId>(list: readonly T[], id: string, by: 1 | -1): readonly T[] {
  const from = list.findIndex((entry) => entry.id === id);
  const entry = list[from];
  if (!entry || !list[from + by]) return list;
  const rest = without(list, id);
  return [...rest.slice(0, from + by), entry, ...rest.slice(from + by)];
}

export const moveCategory =
  (id: string, by: 1 | -1): Edit =>
  (document) => ({ ...document, menu: moveIn(document.menu, id, by) });

export const removeCategory =
  (id: string): Edit =>
  (document) => ({ ...document, menu: without(document.menu, id) });

/** Changes a section, or adds it at the end if it is new. */
export const putCategory =
  (category: Omit<DocumentCategory, "items">): Edit =>
  (document) => ({
    ...document,
    menu: document.menu.some((c) => c.id === category.id)
      ? replaceIn(document.menu, category.id, (c) => ({ ...c, ...category }))
      : [...document.menu, { ...category, items: [] }],
  });

const editItems =
  (change: (items: readonly DocumentItem[], categoryId: string) => readonly DocumentItem[]): Edit =>
  (document) => ({
    ...document,
    menu: document.menu.map((c) => ({ ...c, items: change(c.items, c.id) })),
  });

export const moveItem = (id: string, by: 1 | -1) => editItems((items) => moveIn(items, id, by));

export const removeItem = (id: string) => editItems((items) => without(items, id));

/** Changes a dish where it is, or puts it at the end of the section it is new to. */
export const putItem = (item: DocumentItem, categoryId: string) =>
  editItems((items, id) => {
    if (id !== categoryId) return without(items, item.id);
    return items.some((i) => i.id === item.id)
      ? replaceIn(items, item.id, () => item)
      : [...items, item];
  });
