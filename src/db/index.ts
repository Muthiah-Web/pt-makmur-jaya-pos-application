import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { DDL } from "./ddl";

export type Db = NodePgDatabase<typeof schema>;

/**
 * Mode koneksi:
 * - "postgres": DATABASE_URL terisi (mis. Neon PostgreSQL) -> memakai driver `pg`.
 * - "demo": DATABASE_URL kosong -> database PostgreSQL in-memory (PGlite), data hilang saat server restart.
 * DATABASE_URL hanya dibaca di sisi server dari process.env.
 */
export function getDbMode(): "postgres" | "demo" {
  return process.env.DATABASE_URL ? "postgres" : "demo";
}

type Holder = { __mjDb?: Promise<Db> };

async function init(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  let db: Db;

  if (url) {
    const pool = new Pool({ connectionString: url, max: 5 });
    const client = await pool.connect();
    try {
      // Kunci advisory mencegah race saat beberapa proses melakukan bootstrap bersamaan.
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(72727401)");
      await client.query(DDL);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
    db = drizzle(pool, { schema });
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    const client = new PGlite();
    await client.exec(DDL);
    db = drizzlePglite(client, { schema }) as unknown as Db;
  }

  const { seedIfEmpty } = await import("./seed");
  await seedIfEmpty(db);
  return db;
}

export function getDb(): Promise<Db> {
  const g = globalThis as unknown as Holder;
  if (!g.__mjDb) {
    g.__mjDb = init().catch((err) => {
      g.__mjDb = undefined;
      throw err;
    });
  }
  return g.__mjDb;
}
