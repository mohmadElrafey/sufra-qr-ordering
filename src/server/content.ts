import { toContent, type Published } from "@/domain/content";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import type { SaveBody, SavedContent } from "@/shared/admin-protocol";
import { documentSchema } from "@/shared/content-schema";
import type { Store, StoredContent } from "./store/types";

export const ORIGINAL: Published = { version: 0, content: toContent(DEFAULT_DOCUMENT) };

/** A stored document that no longer fits the schema must never break the site. */
export function fromStored(stored: StoredContent | null): SavedContent {
  const base = {
    version: stored?.version ?? 0,
    savedAt: stored?.savedAt ?? null,
    document: DEFAULT_DOCUMENT,
    unreadable: false,
  };
  if (!stored || stored.document === null) return base;
  const parsed = documentSchema.safeParse(stored.document);
  if (parsed.success) return { ...base, document: parsed.data };
  console.error("Stored content does not fit the schema, using the original:", parsed.error.issues);
  return { ...base, unreadable: true };
}

export async function readPublished(store: Store): Promise<Published> {
  const { version, document } = fromStored(await store.readContent());
  return { version, content: toContent(document) };
}

/** Writes only on top of the version the dashboard was looking at. Answers with what is live now. */
export async function saveContent(
  store: Store,
  { version, document }: SaveBody,
  now: number,
): Promise<{ saved: boolean; current: SavedContent }> {
  const saved = await store.replaceContent(version, document, now);
  const stored = saved
    ? { version: version + 1, document, savedAt: now }
    : await store.readContent();
  return { saved, current: fromStored(stored) };
}
