import "server-only";
import { Pool } from "pg";
import { LIMITS } from "@/domain/limits";
import { createMemoryStore } from "./memory";
import { createPostgresStore } from "./postgres";
import type { Store } from "./types";

export class StorageNotConfigured extends Error {
  constructor() {
    super(
      "Sufra has no storage. Set DATABASE_URL to a Postgres connection string. " +
        "To run a single production process without a database, set ALLOW_MEMORY_STORE=1.",
    );
    this.name = "StorageNotConfigured";
  }
}

/** The store keeps a document for one service day. A few spare places cost nothing. */
const STORE_LIMITS = { liveDemos: 4, demoLifetimeMs: LIMITS.dayMs };

// Kept on globalThis so that hot reloading in development does not wipe the restaurant.
const holder = globalThis as typeof globalThis & { sufraStore?: Store };

export function getStore(): Store {
  holder.sufraStore ??= openStore();
  return holder.sufraStore;
}

function openStore(): Store {
  const url = process.env.DATABASE_URL;
  if (url) return openPostgres(url);
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_STORE !== "1") {
    throw new StorageNotConfigured();
  }
  return createMemoryStore(STORE_LIMITS);
}

function openPostgres(connectionString: string): Store {
  // Many serverless instances share one database, so each keeps few connections and drops idle ones.
  const pool = new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 8_000,
  });
  // Without a listener, a connection dropped while idle would crash the process.
  pool.on("error", (error) => console.error("Postgres connection lost:", error.message));
  return createPostgresStore(
    {
      query: async (sql, params) => ({ rows: (await pool.query(sql, params)).rows }),
      exec: (sql) => pool.query(sql),
    },
    STORE_LIMITS,
  );
}
