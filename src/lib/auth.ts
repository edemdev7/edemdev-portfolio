import { networkInterfaces } from "node:os";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { db, hasDb, schema } from "@/db";
import { site } from "@/config/site";

export const COOKIE_PREFIX = "edemdev";
export const MIN_PASSWORD = 12;

/** False until the database and the secret are set: the public site works, the studio explains what is missing. */
export const studioReady = () => hasDb() && (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32;

const production = process.env.NODE_ENV === "production";

/** In development: this computer under all its names, so a phone on the same network can sign in too. */
const localHosts = () => ["localhost:*", "127.0.0.1:*", ...Object.values(networkInterfaces()).flatMap((l) => l ?? []).filter((n) => n.family === "IPv4" && !n.internal).map((n) => `${n.address}:*`)];

const create = () => betterAuth({
  appName: "EDEMDEV Studio",
  // BETTER_AUTH_URL only counts in production: copied into .env.local, it would lock this computer out.
  baseURL: production ? process.env.BETTER_AUTH_URL || site.url : { allowedHosts: localHosts(), protocol: "http" as const },
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db(), { provider: "pg", schema }),
  // One account, created with `npm run admin:create`. Nobody can register.
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: MIN_PASSWORD, maxPasswordLength: 128 },
  user: { additionalFields: { role: { type: "string", input: false, defaultValue: "none" } } },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  // Kept in the database: a limit in memory would restart with each serverless instance.
  rateLimit: {
    enabled: true, storage: "database", window: 60, max: 60,
    customRules: {
      "/sign-in/email": { window: 15 * 60, max: 8 },
      "/two-factor/*": { window: 5 * 60, max: 10 },
      "/change-password": { window: 15 * 60, max: 8 },
    },
  },
  advanced: { cookiePrefix: COOKIE_PREFIX, ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
  telemetry: { enabled: false },
  plugins: [twoFactor({ issuer: "EDEMDEV Studio" }), nextCookies()],
});

let instance: ReturnType<typeof create> | undefined;
export const auth = () => instance ??= create();
