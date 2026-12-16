import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedRestaurant } from "@/domain/seed";
import { createDemo, executeCommand } from "@/server/demos";
import { createMemoryStore } from "@/server/store/memory";
import { createPostgresStore, type SqlClient } from "@/server/store/postgres";
import type { Restaurant } from "@/domain/restaurant";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import type { Store, StoreLimits } from "@/server/store/types";
import { CONTENT, MINUTE, move, NOW, place } from "./helpers";

const DAY = 24 * 60 * MINUTE;
const limits: StoreLimits = { liveDemos: 3, demoLifetimeMs: DAY };
const state = seedRestaurant(NOW, "ar", CONTENT);

const database = new PGlite();
const client: SqlClient = {
  query: async <Row>(sql: string, params: unknown[]) => ({
    rows: (await database.query<Row>(sql, params)).rows,
  }),
  exec: (sql) => database.exec(sql),
};
afterAll(() => database.close());

const without = (value: object, ...keys: string[]) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));

const versionOf = async (store: Store, id: string, now: number) =>
  (await store.readVersions(id, now))?.demo ?? null;

const drivers: [string, () => Promise<Store>][] = [
  ["memory", async () => createMemoryStore(limits)],
  [
    "postgres",
    async () => {
      await database.exec("DROP TABLE IF EXISTS sufra_demos, sufra_rate_limits, sufra_content");
      return createPostgresStore(client, limits);
    },
  ],
];

describe.each(drivers)("%s store", (_, open) => {
  let store: Store;
  beforeEach(async () => {
    store = await open();
  });

  it("returns exactly what was saved, starting at version 1", async () => {
    await store.create("a", state, NOW);
    expect(await store.read("a", NOW)).toEqual({ state, version: 1 });
    expect(await versionOf(store, "a", NOW)).toBe(1);
  });

  it("knows nothing about other ids", async () => {
    expect(await store.read("nope", NOW)).toBeNull();
    expect(await versionOf(store, "nope", NOW)).toBeNull();
    expect(await store.replace("nope", 1, state)).toBe(false);
  });

  it("hands out copies, so callers cannot change stored data by accident", async () => {
    await store.create("a", state, NOW);
    const first = await store.read("a", NOW);
    (first?.state.orders as unknown[]).length = 0;
    expect((await store.read("a", NOW))?.state.orders).toHaveLength(state.orders.length);
  });

  it("replaces only from the expected version", async () => {
    await store.create("a", state, NOW);
    const changed = { ...state, soldOut: ["tea"] };
    expect(await store.replace("a", 1, changed)).toBe(true);
    expect(await store.replace("a", 1, state)).toBe(false);
    expect(await store.read("a", NOW)).toEqual({ state: changed, version: 2 });
  });

  it("stops serving a demo the moment its 24 hours are over", async () => {
    await store.create("a", state, NOW);
    expect(await versionOf(store, "a", NOW + DAY - 1)).toBe(1);
    expect(await versionOf(store, "a", NOW + DAY)).toBeNull();
    expect(await store.read("a", NOW + DAY)).toBeNull();
  });

  it("evicts the demos closest to expiry when over the cap", async () => {
    for (const [i, id] of ["a", "b", "c", "d"].entries()) await store.create(id, state, NOW + i);
    const left = await Promise.all(["a", "b", "c", "d"].map((id) => versionOf(store, id, NOW + 4)));
    expect(left).toEqual([null, 1, 1, 1]);
  });

  it("removes expired demos before touching live ones", async () => {
    await store.create("old", state, NOW - DAY);
    for (const id of ["a", "b", "c"]) await store.create(id, state, NOW);
    expect(await versionOf(store, "old", NOW - 1)).toBeNull();
    expect(await versionOf(store, "a", NOW)).toBe(1);
  });

  it("keeps the content as one document with a version that only goes up", async () => {
    const renamed = { ...DEFAULT_DOCUMENT, name: { en: "New", ar: "جديد" } };
    expect(await store.readContent()).toBeNull();
    expect(await store.replaceContent(3, renamed, NOW)).toBe(false);
    expect(await store.replaceContent(0, renamed, NOW)).toBe(true);
    expect(await store.readContent()).toEqual({ document: renamed, version: 1, savedAt: NOW });
    expect(await store.replaceContent(0, DEFAULT_DOCUMENT, NOW)).toBe(false);
    expect(await store.replaceContent(1, null, NOW + 5)).toBe(true);
    expect(await store.readContent()).toEqual({ document: null, version: 2, savedAt: NOW + 5 });
  });

  it("lets only one of several simultaneous saves win", async () => {
    for (const version of [0, 1]) {
      const saves = [1, 2, 3].map(() => store.replaceContent(version, DEFAULT_DOCUMENT, NOW));
      expect((await Promise.all(saves)).filter(Boolean)).toHaveLength(1);
    }
  });

  it("answers a poll with both versions and counts the demos that are alive", async () => {
    await store.create("a", state, NOW);
    await store.create("b", state, NOW + 10);
    expect(await store.readVersions("a", NOW)).toEqual({ demo: 1, content: 0 });
    await store.replaceContent(0, DEFAULT_DOCUMENT, NOW);
    expect(await store.readVersions("a", NOW)).toEqual({ demo: 1, content: 1 });
    expect(await store.countDemos(NOW)).toBe(2);
    expect(await store.countDemos(NOW + DAY)).toBe(1);
  });

  it("opens a demo that was stored before the menu could be edited", async () => {
    const orders = state.orders.map((order) => ({
      ...order,
      lines: order.lines.map((line) => without(line, "name", "options", "art")),
    }));
    const old = {
      ...without(state, "restocked", "visitorTable"),
      orders,
      soldOut: ["rice-pudding", "tea"],
    } as unknown as Restaurant;
    await store.create("old", old, NOW);
    expect((await store.read("old", NOW))?.state).toEqual({ ...state, soldOut: ["tea"] });
    const sent = await executeCommand(store, "old", place("o1"), NOW);
    expect(sent.result).toBe("ok");
  });

  it("counts hits per key and starts again in the next window", async () => {
    const start = Math.ceil(NOW / MINUTE) * MINUTE;
    expect(await store.countHit("x", MINUTE, start)).toBe(1);
    expect(await store.countHit("x", MINUTE, start + 1)).toBe(2);
    expect(await store.countHit("y", MINUTE, start + 1)).toBe(1);
    expect(await store.countHit("x", MINUTE, start + MINUTE)).toBe(1);
  });

  it("gives each visitor their own unguessable demo and limits how many", async () => {
    const ids = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const created = await createDemo(store, "visitor", "en", NOW);
      expect(created?.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
      if (created) ids.add(created.id);
    }
    expect(ids.size).toBe(20);
    expect(await createDemo(store, "visitor", "en", NOW)).toBeNull();
    expect(await createDemo(store, "someone-else", "en", NOW)).not.toBeNull();
  });

  it("loses no order when many tables send at the same moment", async () => {
    await store.create("a", state, NOW);
    const sent = await Promise.all(
      Array.from({ length: 6 }, (_, i) => executeCommand(store, "a", place(`o${i}`, i + 1), NOW)),
    );
    expect(sent.map((s) => s.result)).toEqual(Array(6).fill("ok"));
    const saved = await store.read("a", NOW);
    const added = saved?.state.orders.slice(state.orders.length) ?? [];
    expect(new Set(added.map((o) => o.number)).size).toBe(6);
    expect(saved?.version).toBe(7);
  });

  it("does not write when a command is repeated, and reports broken rules with the current state", async () => {
    await store.create("a", state, NOW);
    await executeCommand(store, "a", place("o1"), NOW);
    await executeCommand(store, "a", place("o1"), NOW);
    expect(await versionOf(store, "a", NOW)).toBe(2);
    expect(await executeCommand(store, "a", move("o1", "served"), NOW)).toMatchObject({
      result: "rejected",
      error: { code: "already_moved" },
      demo: { version: 2 },
    });
    expect(await executeCommand(store, "gone", place("o1"), NOW)).toEqual({ result: "missing" });
  });
});

it("creates the schema once even when several instances start together", async () => {
  await database.exec("DROP TABLE IF EXISTS sufra_demos, sufra_rate_limits, sufra_content");
  const stores = Array.from({ length: 3 }, () => createPostgresStore(client, limits));
  await Promise.all(stores.map((s, i) => s.create(`s${i}`, state, NOW)));
  expect(await stores[0]?.readVersions("s2", NOW)).toEqual({ demo: 1, content: 0 });
});
