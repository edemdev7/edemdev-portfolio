import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { strictSsl } from "./url";

/**
 * Plain PostgreSQL, through the standard driver: the same code runs with Neon on Vercel and with a database on a VPS.
 * Opened on first use, so the portfolio still builds and runs where no database is configured.
 */
const store = globalThis as unknown as { edemdevDb?: NodePgDatabase<typeof schema> & { $client: Pool } };

export const hasDb = () => !!process.env.DATABASE_URL;

export function db() {
  if (store.edemdevDb) return store.edemdevDb;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing");
  // Small and short-lived: each serverless instance keeps few connections, and lets the database fall asleep.
  const pool = new Pool({ connectionString: strictSsl(process.env.DATABASE_URL), max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  pool.on("error", (error) => console.error("Database connection", error.message));
  return store.edemdevDb = drizzle(pool, { schema });
}
export { schema };
