import "./env";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { strictSsl } from "@/db/url";

/** Applies the files of /drizzle that the database has not seen yet. Runs before each production build on Vercel. */
const auto = process.argv.includes("--on-deploy");
// Migrations need a direct connection: a pooled one can drop the lock halfway.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

async function main() {
  if (auto && process.env.VERCEL_ENV !== "production") return console.log("Base : pas de migration hors production.");
  if (!url) {
    if (auto) return console.log("Base : DATABASE_URL absente, le site est publié sans le blog.");
    throw new Error("DATABASE_URL est absente. Ajoutez-la dans .env.local.");
  }
  const client = new Client({ connectionString: strictSsl(url) });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(727274)"); // two deployments at once take turns
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log("Base : à jour.");
  } finally { await client.end(); }
}
main().catch((error) => { console.error("Base : échec de la migration.", error instanceof Error ? error.message : error); process.exit(1); });
