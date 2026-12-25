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
  experimental: { serverActions: { bodySizeLimit: "4mb" } }, // long articles, in two languages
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
        // The studio is never cached, indexed or shown inside another page.
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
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
