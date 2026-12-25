import { existsSync } from "node:fs";

/** Scripts run outside Next.js: they read the same files. Variables already set win. */
for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);
