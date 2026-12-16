import type { Restaurant } from "@/domain/restaurant";
import { windowEnd } from "./memory";
import type { DemoStore, StoreLimits } from "./types";

/** The small part of a Postgres client this store needs; `pg` and PGlite both fit it. */
export interface SqlClient {
  query<Row>(sql: string, params: unknown[]): Promise<{ rows: Row[] }>;
  /** Runs several statements at once, without parameters. */
  exec(sql: string): Promise<unknown>;
}

// CREATE ... IF NOT EXISTS is not safe when two cold instances run it at the same moment,
// so a transaction-scoped advisory lock makes them take turns.
const SCHEMA = `
  BEGIN;
  SELECT pg_advisory_xact_lock(7238462);
  CREATE TABLE IF NOT EXISTS sufra_demos (
    id text PRIMARY KEY,
    state jsonb NOT NULL,
    version integer NOT NULL,
    expires_at timestamptz NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sufra_demos_expires_at ON sufra_demos (expires_at);
  CREATE TABLE IF NOT EXISTS sufra_rate_limits (
    key text PRIMARY KEY,
    hits integer NOT NULL,
    ends_at timestamptz NOT NULL
  );
  COMMIT;
`;

export function createPostgresStore(client: SqlClient, limits: StoreLimits): DemoStore {
  let schemaReady: Promise<unknown> | null = null;
  const ensureSchema = () => {
    schemaReady ??= client.exec(SCHEMA).catch((error: unknown) => {
      schemaReady = null; // Let the next request try again.
      throw error;
    });
    return schemaReady;
  };

  async function query<Row>(sql: string, params: unknown[]): Promise<Row[]> {
    await ensureSchema();
    return (await client.query<Row>(sql, params)).rows;
  }

  return {
    async create(id, state, now) {
      const time = new Date(now);
      await query("DELETE FROM sufra_demos WHERE expires_at <= $1", [time]);
      await query("DELETE FROM sufra_rate_limits WHERE ends_at <= $1", [time]);
      await query(
        "INSERT INTO sufra_demos (id, state, version, expires_at) VALUES ($1, $2::jsonb, 1, $3)",
        [id, JSON.stringify(state), new Date(now + limits.demoLifetimeMs)],
      );
      await query(
        `DELETE FROM sufra_demos WHERE id IN (
           SELECT id FROM sufra_demos ORDER BY expires_at DESC, id OFFSET $1
         )`,
        [limits.liveDemos],
      );
    },

    async read(id, now) {
      const [row] = await query<{ state: Restaurant; version: number }>(
        "SELECT state, version FROM sufra_demos WHERE id = $1 AND expires_at > $2",
        [id, new Date(now)],
      );
      return row ?? null;
    },

    async readVersion(id, now) {
      const [row] = await query<{ version: number }>(
        "SELECT version FROM sufra_demos WHERE id = $1 AND expires_at > $2",
        [id, new Date(now)],
      );
      return row?.version ?? null;
    },

    async replace(id, expectedVersion, state) {
      const rows = await query(
        `UPDATE sufra_demos SET state = $3::jsonb, version = version + 1
         WHERE id = $1 AND version = $2 RETURNING version`,
        [id, expectedVersion, JSON.stringify(state)],
      );
      return rows.length === 1;
    },

    async countHit(key, windowMs, now) {
      const [row] = await query<{ hits: number }>(
        `INSERT INTO sufra_rate_limits AS r (key, hits, ends_at) VALUES ($1, 1, $2)
         ON CONFLICT (key) DO UPDATE SET
           hits = CASE WHEN r.ends_at <= $3 THEN 1 ELSE r.hits + 1 END,
           ends_at = CASE WHEN r.ends_at <= $3 THEN excluded.ends_at ELSE r.ends_at END
         RETURNING hits`,
        [key, new Date(windowEnd(windowMs, now)), new Date(now)],
      );
      return row?.hits ?? 1;
    },
  };
}
