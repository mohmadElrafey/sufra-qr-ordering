import type { Published } from "@/domain/content";
import { applyCommand, openRestaurant, type Command, type DomainError } from "@/domain/restaurant";
import { readPublished } from "./content";
import type { Store, StoredDemo } from "./store/types";

const WRITE_ATTEMPTS = 8;

/** The restaurant is one stored document. Every guest and every staff screen works on this one. */
const HOUSE = "house";

/**
 * The restaurant as it is now. The store keeps a document for one service day, so the first request
 * after that opens a new day with an empty board.
 */
export async function readHouse(store: Store, now: number): Promise<StoredDemo> {
  const open = await store.read(HOUSE, now);
  if (open) return open;
  const state = openRestaurant(now);
  try {
    await store.create(HOUSE, state, now);
    return { state, version: 1 };
  } catch (error) {
    // Another instance opened the day at the same moment: use theirs.
    const theirs = await store.read(HOUSE, now);
    if (theirs) return theirs;
    throw error;
  }
}

/** Both versions a screen depends on, or null before the day was opened. */
export const readHouseVersions = (store: Store, now: number) => store.readVersions(HOUSE, now);

export type Execution =
  | { result: "ok"; demo: StoredDemo; published: Published }
  | { result: "rejected"; error: DomainError; demo: StoredDemo; published: Published }
  | { result: "busy" };

/**
 * Read, decide, compare-and-swap. If another request wrote in between, decide again on the fresh
 * state, so no update is ever lost and no lock is held while the code runs.
 */
export async function executeCommand(
  store: Store,
  command: Command,
  now: number,
): Promise<Execution> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const [demo, published] = await Promise.all([readHouse(store, now), readPublished(store)]);

    const outcome = applyCommand(demo.state, command, now, published.content);
    if (!outcome.ok) return { result: "rejected", error: outcome.error, demo, published };
    if (outcome.state === demo.state) return { result: "ok", demo, published };

    if (await store.replace(HOUSE, demo.version, outcome.state)) {
      const saved = { state: outcome.state, version: demo.version + 1 };
      return { result: "ok", demo: saved, published };
    }
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 20 * (attempt + 1)));
  }
  return { result: "busy" };
}
