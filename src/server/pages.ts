import "server-only";
import { cache } from "react";
import type { Published } from "@/domain/content";
import type { Locale } from "@/domain/text";
import { seedRestaurant } from "@/domain/seed";
import { demoIdSchema, type FullSnapshot } from "@/shared/protocol";
import { ORIGINAL, readPublished } from "./content";
import { toFullSnapshot } from "./http";
import { rememberedDemoId } from "./session";
import { getStore } from "./store";
import type { Store } from "./store/types";

/** Longer than a sleeping database needs to wake up, shorter than a visitor's patience. */
const FIRST_PAINT_MS = 4_000;

/** Null when the storage is missing, broken or too slow. The page must open anyway. */
async function readInTime<T>(read: (store: Store) => Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The database took too long")), FIRST_PAINT_MS);
  });
  try {
    return await Promise.race([read(getStore()), timeout]);
  } catch (error) {
    console.error(error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The content for this page, read once per request. Without a database the page opens with the
 * original; if the database was only slow, the first poll brings the real content.
 */
export const publishedContent = cache(
  async (): Promise<Published> => (await readInTime(readPublished)) ?? ORIGINAL,
);

/**
 * A returning visitor gets their stored restaurant. Anyone else gets a seeded one that exists only
 * in this response; the browser then asks for a stored copy. The first paint is therefore never
 * empty, and crawlers or link previews never create demos.
 */
export async function loadHome(
  locale: Locale,
): Promise<{ id: string | null; snapshot: FullSnapshot }> {
  const now = Date.now();
  const id = await rememberedDemoId();
  // If the demo cannot be read, the browser's own request will fail too and explain it on the page.
  const [published, demo] = await Promise.all([
    publishedContent(),
    id && readInTime((store) => store.read(id, now)),
  ]);
  if (id && demo) return { id, snapshot: toFullSnapshot(demo, published, now) };
  const state = seedRestaurant(now, locale, published.content);
  return { id: null, snapshot: { version: 0, now, state, published } };
}

/** Null when the link is malformed, expired or unknown. */
export async function loadDemo(
  rawId: string,
  table?: number,
): Promise<{ id: string; snapshot: FullSnapshot } | null> {
  const id = demoIdSchema.safeParse(rawId);
  if (!id.success) return null;
  const now = Date.now();
  const [demo, published] = await Promise.all([getStore().read(id.data, now), publishedContent()]);
  return demo && { id: id.data, snapshot: toFullSnapshot(demo, published, now, table) };
}
