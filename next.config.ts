import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/**
 * Lets phones and other computers use the "Network" address shown by `npm run dev`.
 * Reads this machine's own addresses, so it keeps working when the router changes them.
 * Next.js only uses this setting in development: the published site is not affected.
 */
const localAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((net) => net.family === "IPv4" && !net.internal)
  .map((net) => net.address);

const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: localAddresses,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 82] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/:dir(scenes|missions|character)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default config;
