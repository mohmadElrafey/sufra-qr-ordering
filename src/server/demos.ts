import { randomBytes } from "node:crypto";
import { LIMITS } from "@/domain/limits";
import { applyCommand, type Command, type DomainError } from "@/domain/restaurant";
import { seedRestaurant } from "@/domain/seed";
import type { Locale } from "@/domain/text";
import type { DemoStore, StoredDemo } from "./store/types";

const WRITE_ATTEMPTS = 8;

/** 128 random bits: whoever has the link has the demo, so it must not be guessable. */
const newDemoId = () => randomBytes(16).toString("base64url");

export type Created = { id: string; demo: StoredDemo };

/** Returns null when this visitor has created too many demos in a short time. */
export async function createDemo(
  store: DemoStore,
  visitorKey: string,
  locale: Locale,
  now: number,
): Promise<Created | null> {
  const hits = await store.countHit(visitorKey, LIMITS.creationWindowMs, now);
  if (hits > LIMITS.creationsPerWindow) return null;
  const id = newDemoId();
  const state = seedRestaurant(now, locale);
  await store.create(id, state, now);
  return { id, demo: { state, version: 1 } };
}

export type Execution =
  | { result: "ok"; demo: StoredDemo }
  | { result: "rejected"; error: DomainError; demo: StoredDemo }
  | { result: "missing" }
  | { result: "busy" };

/**
 * Read, decide, compare-and-swap. If another request wrote in between, decide again on the fresh
 * state, so no update is ever lost and no lock is held while the code runs.
 */
export async function executeCommand(
  store: DemoStore,
  id: string,
  command: Command,
  now: number,
): Promise<Execution> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const demo = await store.read(id, now);
    if (!demo) return { result: "missing" };

    const outcome = applyCommand(demo.state, command, now);
    if (!outcome.ok) return { result: "rejected", error: outcome.error, demo };
    if (outcome.state === demo.state) return { result: "ok", demo };

    if (await store.replace(id, demo.version, outcome.state)) {
      return { result: "ok", demo: { state: outcome.state, version: demo.version + 1 } };
    }
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 20 * (attempt + 1)));
  }
  return { result: "busy" };
}
