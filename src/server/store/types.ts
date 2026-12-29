import type { ContentDocument } from "@/domain/content";
import type { Restaurant } from "@/domain/restaurant";

export type StoredDemo = { state: Restaurant; version: number };

/** `document` is null when the original content was restored, and unchecked otherwise. */
export type StoredContent = { document: unknown; version: number; savedAt: number };

export type StoreLimits = { liveDemos: number; demoLifetimeMs: number };

/**
 * The restaurant is stored as one versioned document that lives for a service day (the store calls
 * such a document a demo), and so is the content the owner edits. Times are passed in, never read
 * from the database clock, so both drivers behave the same and can be tested without waiting.
 */
export interface Store {
  /**
   * Saves a new demo at version 1 and evicts those closest to expiry once over the cap. Fails if a
   * live one has this id, so two instances cannot both open the same day.
   */
  create(id: string, state: Restaurant, now: number): Promise<void>;
  /** Expired demos read as missing, even before they are deleted. */
  read(id: string, now: number): Promise<StoredDemo | null>;
  /** Both versions a screen depends on, in one cheap lookup. Content never saved is version 0. */
  readVersions(id: string, now: number): Promise<{ demo: number; content: number } | null>;
  /** Compare-and-swap: writes only if nobody else wrote since `expectedVersion`. */
  replace(id: string, expectedVersion: number, state: Restaurant): Promise<boolean>;
  countDemos(now: number): Promise<number>;
  /** Null while the owner never changed anything. */
  readContent(): Promise<StoredContent | null>;
  /** Compare-and-swap like `replace`; `expectedVersion` 0 means it was never saved. */
  replaceContent(
    expectedVersion: number,
    document: ContentDocument | null,
    now: number,
  ): Promise<boolean>;
  /** Counts a hit on `key` in the current window and returns the total so far. */
  countHit(key: string, windowMs: number, now: number): Promise<number>;
}
