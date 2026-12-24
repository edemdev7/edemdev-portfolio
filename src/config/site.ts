const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "EDEMDEV",
  url: (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, ""),
  /** Hide every unconfirmed item with NEXT_PUBLIC_SHOW_PLACEHOLDERS=false. */
  showPlaceholders: process.env.NEXT_PUBLIC_SHOW_PLACEHOLDERS !== "false",
};
