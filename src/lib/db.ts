import fs from "node:fs";
import path from "node:path";
import knex, { type Knex } from "knex";

/**
 * Database connection.
 *
 * - On Hostinger: MySQL. Creating a database for the website sets DB_HOST,
 *   DB_PORT, DB_NAME, DB_USER, DB_PASSWORD and DATABASE_URL automatically.
 * - Locally (none of those set): a SQLite file in ./data/, so nothing needs
 *   installing to try the app.
 *
 * No tables yet - the data model will follow from Zoe's design.
 */

export type DbEngine = "mysql" | "sqlite";

const cache = globalThis as unknown as { aisDb?: { engine: DbEngine; knex: Knex } };

function create(): { engine: DbEngine; knex: Knex } {
  const env = process.env;

  if (env.DB_HOST) {
    return {
      engine: "mysql",
      knex: knex({
        client: "mysql2",
        connection: {
          // Hostinger advises 127.0.0.1: "localhost" can resolve to IPv6.
          host: env.DB_HOST === "localhost" ? "127.0.0.1" : env.DB_HOST,
          port: Number(env.DB_PORT || 3306),
          user: env.DB_USER,
          password: env.DB_PASSWORD,
          database: env.DB_NAME,
          charset: "utf8mb4",
        },
        pool: { min: 0, max: 5 },
      }),
    };
  }

  if (env.DATABASE_URL?.startsWith("mysql")) {
    return {
      engine: "mysql",
      knex: knex({ client: "mysql2", connection: env.DATABASE_URL, pool: { min: 0, max: 5 } }),
    };
  }

  const file = path.join(process.cwd(), "data", "local.sqlite");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return {
    engine: "sqlite",
    knex: knex({ client: "better-sqlite3", connection: { filename: file }, useNullAsDefault: true }),
  };
}

/** The shared connection, created on first use (never at build time). */
export function getDb() {
  cache.aisDb ??= create();
  return cache.aisDb;
}

export async function checkDatabase(): Promise<{ ok: boolean; engine: DbEngine; error?: string }> {
  const { engine, knex } = getDb();
  try {
    await knex.raw("select 1");
    return { ok: true, engine };
  } catch (err) {
    console.error("Database check failed:", err);
    return { ok: false, engine, error: "Could not connect to the database" };
  }
}
