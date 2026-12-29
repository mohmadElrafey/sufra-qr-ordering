import "server-only";
import { cache } from "react";
import type { Published } from "@/domain/content";
import { openRestaurant } from "@/domain/restaurant";
import type { FullSnapshot } from "@/shared/protocol";
import { ORIGINAL, readPublished } from "./content";
import { readHouse } from "./house";
import { toFullSnapshot, type Viewer } from "./http";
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
 * What a screen starts with. If the restaurant cannot be read in time the page opens on an empty
 * one, and the browser's first poll brings the real state or says what is wrong.
 */
export async function loadRestaurant(viewer: Viewer): Promise<FullSnapshot> {
  const now = Date.now();
  const [published, house] = await Promise.all([
    publishedContent(),
    readInTime((store) => readHouse(store, now)),
  ]);
  if (house) return toFullSnapshot(house, published, now, viewer);
  return { version: 0, now, state: openRestaurant(now), published };
}
