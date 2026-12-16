import { randomBytes } from "node:crypto";
import type { Published } from "@/domain/content";
import { LIMITS } from "@/domain/limits";
import { applyCommand, type Command, type DomainError } from "@/domain/restaurant";
import { seedRestaurant } from "@/domain/seed";
import type { Locale } from "@/domain/text";
import { readPublished } from "./content";
import type { Store, StoredDemo } from "./store/types";

const WRITE_ATTEMPTS = 8;

/** 128 random bits: whoever has the link has the demo, so it must not be guessable. */
const newDemoId = () => randomBytes(16).toString("base64url");

export type Created = { id: string; demo: StoredDemo; published: Published };

/** Returns null when this visitor has created too many demos in a short time. */
export async function createDemo(
  store: Store,
  visitorKey: string,
  locale: Locale,
  now: number,
): Promise<Created | null> {
  const hits = await store.countHit(visitorKey, LIMITS.creationWindowMs, now);
  if (hits > LIMITS.creationsPerWindow) return null;
  const id = newDemoId();
  const published = await readPublished(store);
  const state = seedRestaurant(now, locale, published.content);
  await store.create(id, state, now);
  return { id, demo: { state, version: 1 }, published };
}

export type Execution =
  | { result: "ok"; demo: StoredDemo; published: Published }
  | { result: "rejected"; error: DomainError; demo: StoredDemo; published: Published }
  | { result: "missing" }
  | { result: "busy" };

/**
 * Read, decide, compare-and-swap. If another request wrote in between, decide again on the fresh
 * state, so no update is ever lost and no lock is held while the code runs.
 */
export async function executeCommand(
  store: Store,
  id: string,
  command: Command,
  now: number,
): Promise<Execution> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const [demo, published] = await Promise.all([store.read(id, now), readPublished(store)]);
    if (!demo) return { result: "missing" };

    const outcome = applyCommand(demo.state, command, now, published.content);
    if (!outcome.ok) return { result: "rejected", error: outcome.error, demo, published };
    if (outcome.state === demo.state) return { result: "ok", demo, published };

    if (await store.replace(id, demo.version, outcome.state)) {
      const saved = { state: outcome.state, version: demo.version + 1 };
      return { result: "ok", demo: saved, published };
    }
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 20 * (attempt + 1)));
  }
  return { result: "busy" };
}
