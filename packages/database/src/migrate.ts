import { join } from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./client";

try {
  await migrate(db, { migrationsFolder: join(import.meta.dir, "../drizzle") });
  console.log("Quiz database is up to date.");
} finally {
  await db.$client.end();
}
