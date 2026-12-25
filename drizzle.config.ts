import { defineConfig } from "drizzle-kit";

/** After changing src/db/schema.ts: `npm run db:generate` writes the migration, `npm run db:migrate` applies it. */
export default defineConfig({ dialect: "postgresql", schema: "./src/db/schema.ts", out: "./drizzle" });
