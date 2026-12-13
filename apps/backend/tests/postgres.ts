import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { checkFlow } from "./flow";
import { checkLiveRoom } from "./live";
import { testClient } from "./request";

if (!process.env.TEST_DATABASE_URL) {
  throw new Error("Set TEST_DATABASE_URL to a disposable PostgreSQL test database.");
}

// Scope the pool to the newly created schema, including migration DDL.
const schema = "quiz_test_" + randomUUID().replaceAll("-", "");
const url = new URL(process.env.TEST_DATABASE_URL);
url.searchParams.set("options", "-c search_path=" + schema);
process.env.DATABASE_URL = url.href;
const { db } = await import("database");
process.env.COOKIE_SECRET = randomUUID();
const { app, attachLiveRooms } = await import("../index");
const pool = db.$client;
const migrations = join(import.meta.dir, "../../../packages/database/drizzle");
let created = false;
try {
  await pool.query('create schema "' + schema + '"');
  created = true;
  const current = await pool.query("select current_schema() as name");
  if (current.rows[0].name !== schema) throw new Error("Could not isolate the test schema.");
  const folders = await readdir(migrations, { withFileTypes: true });
  for (const folder of folders
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()) {
    const migration = await readFile(join(migrations, folder, "migration.sql"), "utf8");
    await pool.query(migration);
  }
  await checkFlow(testClient(app), (playerId: string) =>
    pool.query(
      "update participant_answers set started_at = now() - interval '31 seconds', deadline_at = now() - interval '1 second' where participant_id = $1 and completed_at is null",
      [playerId],
    ),
  );
  const server = app.listen(0, "127.0.0.1");
  const detach = attachLiveRooms(server);
  try {
    await checkLiveRoom(server);
  } finally {
    detach();
    server.close();
  }
  console.log("PostgreSQL quiz and WebSocket flows passed.");
} finally {
  if (created) await pool.query('drop schema "' + schema + '" cascade');
  await pool.end();
}
