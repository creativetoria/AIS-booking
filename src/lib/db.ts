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
 * The tables are created on first use by ensureSchema() below.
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

/**
 * Creates any missing tables. Safe to run on every start.
 * Times are stored as "HH:MM" and dates as "YYYY-MM-DD" in the school's own
 * local time, so there are no time zone conversions.
 */
export async function ensureSchema(k: Knex) {
  const create = async (name: string, build: (t: Knex.CreateTableBuilder) => void) => {
    if (!(await k.schema.hasTable(name))) await k.schema.createTable(name, build);
  };

  // A parent-teacher day. year_groups: comma-separated list, empty = whole school.
  await create("events", (t) => {
    t.increments("id");
    t.string("name").notNullable();
    t.string("date", 10).notNullable();
    t.string("start_time", 5).notNullable();
    t.string("end_time", 5).notNullable();
    t.integer("meeting_minutes").notNullable();
    t.integer("changeover_minutes").notNullable();
    t.string("year_groups").nullable();
  });

  await create("teachers", (t) => {
    t.increments("id");
    t.string("name").notNullable();
    t.string("room").nullable();
    t.string("token", 64).notNullable().unique();
  });

  await create("parents", (t) => {
    t.increments("id");
    t.string("name").nullable();
    t.string("email").notNullable().unique();
    t.string("token", 64).notNullable().unique();
  });

  await create("students", (t) => {
    t.increments("id");
    t.string("first_name").notNullable();
    t.string("last_name").notNullable();
    t.string("class_name").notNullable();
    t.string("year_group").nullable();
  });

  // A pupil can have more than one parent (for example two households).
  await create("student_parents", (t) => {
    t.integer("student_id").unsigned().notNullable();
    t.integer("parent_id").unsigned().notNullable();
    t.primary(["student_id", "parent_id"]);
  });

  // Which teacher takes the pupil for which subject.
  await create("student_teachers", (t) => {
    t.increments("id");
    t.integer("student_id").unsigned().notNullable();
    t.integer("teacher_id").unsigned().notNullable();
    t.string("subject").notNullable();
  });

  // Notes teachers (or the office) keep on a pupil's file. "shared" notes
  // are seen by every member of staff who can see the pupil; "private"
  // notes only by the person who wrote them.
  await create("notes", (t) => {
    t.increments("id");
    t.integer("student_id").unsigned().notNullable().index();
    t.string("author_kind", 10).notNullable(); // "teacher" | "office"
    t.integer("teacher_id").unsigned().nullable();
    t.string("visibility", 10).notNullable(); // "shared" | "private"
    t.text("body").notNullable();
    t.timestamp("created_at").defaultTo(k.fn.now());
  });

  // Emails the system has written. In the demo they are shown, not sent.
  await create("outbox", (t) => {
    t.increments("id");
    t.integer("event_id").unsigned().nullable();
    t.string("to_email").notNullable();
    t.string("to_name").nullable();
    t.string("subject").notNullable();
    t.text("body").notNullable();
    t.string("link_path").nullable();
    t.timestamp("created_at").defaultTo(k.fn.now());
  });

  // Columns added after the first version: add them to older databases.
  const addColumn = async (table: string, column: string, build: (t: Knex.AlterTableBuilder) => void) => {
    if (!(await k.schema.hasColumn(table, column))) await k.schema.alterTable(table, build);
  };
  await addColumn("students", "email", (t) => t.string("email").nullable());
  await addColumn("students", "allergies", (t) => t.text("allergies").nullable());
  await addColumn("students", "dietary", (t) => t.text("dietary").nullable());
  await addColumn("events", "bookings_open", (t) => t.boolean("bookings_open").notNullable().defaultTo(false));

  // The unique keys are what make double bookings impossible.
  await create("appointments", (t) => {
    t.increments("id");
    t.integer("event_id").unsigned().notNullable();
    t.integer("student_id").unsigned().notNullable();
    t.integer("teacher_id").unsigned().notNullable();
    t.integer("parent_id").unsigned().notNullable();
    t.string("start_time", 5).notNullable();
    t.string("end_time", 5).notNullable();
    t.timestamp("created_at").defaultTo(k.fn.now());
    t.unique(["event_id", "teacher_id", "start_time"]); // a teacher is in one meeting at a time
    t.unique(["event_id", "parent_id", "start_time"]); // a parent is in one place at a time
    t.unique(["event_id", "student_id", "teacher_id"]); // one meeting per pupil per teacher
  });
}
