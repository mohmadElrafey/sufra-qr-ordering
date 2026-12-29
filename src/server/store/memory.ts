import type { Restaurant } from "@/domain/restaurant";
import type { Store, StoredDemo, StoreLimits } from "./types";

type Row = { json: string; version: number; expiresAt: number };

/** For local development and tests. Data lives in one process and is gone when it stops. */
export function createMemoryStore(limits: StoreLimits): Store {
  const demos = new Map<string, Row>();
  const hits = new Map<string, { count: number; endsAt: number }>();

  let content: { json: string; version: number; savedAt: number } | null = null;

  const live = (id: string, now: number): Row | null => {
    const row = demos.get(id);
    return row && row.expiresAt > now ? row : null;
  };

  return {
    async create(id, state, now) {
      for (const [key, row] of demos) if (row.expiresAt <= now) demos.delete(key);
      for (const [key, window] of hits) if (window.endsAt <= now) hits.delete(key);
      if (demos.has(id)) throw new Error(`"${id}" is already stored`);
      demos.set(id, {
        json: JSON.stringify(state),
        version: 1,
        expiresAt: now + limits.demoLifetimeMs,
      });
      const oldestFirst = [...demos].sort(([, a], [, b]) => a.expiresAt - b.expiresAt);
      for (const [key] of oldestFirst.slice(0, -limits.liveDemos)) demos.delete(key);
    },

    async read(id, now): Promise<StoredDemo | null> {
      const row = live(id, now);
      return row && { state: JSON.parse(row.json) as Restaurant, version: row.version };
    },

    async readVersions(id, now) {
      const row = live(id, now);
      return row && { demo: row.version, content: content?.version ?? 0 };
    },

    async replace(id, expectedVersion, state) {
      const row = demos.get(id);
      if (!row || row.version !== expectedVersion) return false;
      demos.set(id, { ...row, json: JSON.stringify(state), version: expectedVersion + 1 });
      return true;
    },

    async countDemos(now) {
      return [...demos.values()].filter((row) => row.expiresAt > now).length;
    },

    async readContent() {
      if (!content) return null;
      const { json, version, savedAt } = content;
      return { document: JSON.parse(json), version, savedAt };
    },

    async replaceContent(expectedVersion, document, now) {
      if ((content?.version ?? 0) !== expectedVersion) return false;
      content = { json: JSON.stringify(document), version: expectedVersion + 1, savedAt: now };
      return true;
    },

    async countHit(key, windowMs, now) {
      const current = hits.get(key);
      const window =
        current && current.endsAt > now ? current : { count: 0, endsAt: windowEnd(windowMs, now) };
      window.count += 1;
      hits.set(key, window);
      return window.count;
    },
  };
}

/** Windows are aligned to the clock, so every server instance agrees on where one ends. */
export function windowEnd(windowMs: number, now: number): number {
  return (Math.floor(now / windowMs) + 1) * windowMs;
}
