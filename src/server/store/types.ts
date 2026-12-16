import type { Restaurant } from "@/domain/restaurant";

export type StoredDemo = { state: Restaurant; version: number };

export type StoreLimits = { liveDemos: number; demoLifetimeMs: number };

/**
 * A demo restaurant is stored as one versioned document. Times are passed in, never read from the
 * database clock, so both drivers behave the same and can be tested without waiting.
 */
export interface DemoStore {
  /** Saves a new demo at version 1 and evicts those closest to expiry once over the cap. */
  create(id: string, state: Restaurant, now: number): Promise<void>;
  /** Expired demos read as missing, even before they are deleted. */
  read(id: string, now: number): Promise<StoredDemo | null>;
  readVersion(id: string, now: number): Promise<number | null>;
  /** Compare-and-swap: writes only if nobody else wrote since `expectedVersion`. */
  replace(id: string, expectedVersion: number, state: Restaurant): Promise<boolean>;
  /** Counts a hit on `key` in the current window and returns the total so far. */
  countHit(key: string, windowMs: number, now: number): Promise<number>;
}
