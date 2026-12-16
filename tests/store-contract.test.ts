import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedRestaurant } from "@/domain/seed";
import { createDemo, executeCommand } from "@/server/demos";
import { createMemoryStore } from "@/server/store/memory";
import { createPostgresStore, type SqlClient } from "@/server/store/postgres";
import type { DemoStore, StoreLimits } from "@/server/store/types";
import { MINUTE, move, NOW, place } from "./helpers";

const DAY = 24 * 60 * MINUTE;
const limits: StoreLimits = { liveDemos: 3, demoLifetimeMs: DAY };
const state = seedRestaurant(NOW, "ar");

const database = new PGlite();
const client: SqlClient = {
  query: async <Row>(sql: string, params: unknown[]) => ({
    rows: (await database.query<Row>(sql, params)).rows,
  }),
  exec: (sql) => database.exec(sql),
};
afterAll(() => database.close());

const drivers: [string, () => Promise<DemoStore>][] = [
  ["memory", async () => createMemoryStore(limits)],
  [
    "postgres",
    async () => {
      await database.exec("DROP TABLE IF EXISTS sufra_demos, sufra_rate_limits");
      return createPostgresStore(client, limits);
    },
  ],
];

describe.each(drivers)("%s store", (_, open) => {
  let store: DemoStore;
  beforeEach(async () => {
    store = await open();
  });

  it("returns exactly what was saved, starting at version 1", async () => {
    await store.create("a", state, NOW);
    expect(await store.read("a", NOW)).toEqual({ state, version: 1 });
    expect(await store.readVersion("a", NOW)).toBe(1);
  });

  it("knows nothing about other ids", async () => {
    expect(await store.read("nope", NOW)).toBeNull();
    expect(await store.readVersion("nope", NOW)).toBeNull();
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
    expect(await store.readVersion("a", NOW + DAY - 1)).toBe(1);
    expect(await store.readVersion("a", NOW + DAY)).toBeNull();
    expect(await store.read("a", NOW + DAY)).toBeNull();
  });

  it("evicts the demos closest to expiry when over the cap", async () => {
    for (const [i, id] of ["a", "b", "c", "d"].entries()) await store.create(id, state, NOW + i);
    const left = await Promise.all(
      ["a", "b", "c", "d"].map((id) => store.readVersion(id, NOW + 4)),
    );
    expect(left).toEqual([null, 1, 1, 1]);
  });

  it("removes expired demos before touching live ones", async () => {
    await store.create("old", state, NOW - DAY);
    for (const id of ["a", "b", "c"]) await store.create(id, state, NOW);
    expect(await store.readVersion("old", NOW - 1)).toBeNull();
    expect(await store.readVersion("a", NOW)).toBe(1);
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
    expect(await store.readVersion("a", NOW)).toBe(2);
    expect(await executeCommand(store, "a", move("o1", "served"), NOW)).toMatchObject({
      result: "rejected",
      error: { code: "already_moved" },
      demo: { version: 2 },
    });
    expect(await executeCommand(store, "gone", place("o1"), NOW)).toEqual({ result: "missing" });
  });
});

it("creates the schema once even when several instances start together", async () => {
  await database.exec("DROP TABLE IF EXISTS sufra_demos, sufra_rate_limits");
  const stores = Array.from({ length: 3 }, () => createPostgresStore(client, limits));
  await Promise.all(stores.map((s, i) => s.create(`s${i}`, state, NOW)));
  expect(await stores[0]?.readVersion("s2", NOW)).toBe(1);
});
