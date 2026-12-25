import type { NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { findArticles } from "@/lib/blog/public";
import { SLUG } from "@/lib/blog/rules";

/** Search, filters and « Charger plus » of the public blog. Reads only what is online. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams, locale = p.get("locale") ?? "", term = (k: string) => { const v = p.get(k) ?? ""; return SLUG.test(v) && v.length <= 90 ? v : undefined; };
  const page = Number(p.get("page") ?? 1);
  if (!isLocale(locale) || !Number.isInteger(page) || page < 1 || page > 500) return Response.json({ message: "Bad request" }, { status: 400 });
  const q = (p.get("q") ?? "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 80);
  try {
    const found = await findArticles(locale, { ...(q ? { q: q.toLowerCase() } : {}), category: term("category"), tag: term("tag"), page });
    return Response.json(found, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) { console.error("Blog search", error); return Response.json({ message: "Unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
