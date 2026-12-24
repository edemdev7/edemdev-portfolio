import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

/** Adds the language to addresses that lack one: /about becomes /fr/about or /en/about. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isLocale(pathname.split("/")[1] ?? "")) return NextResponse.next();
  const saved = req.cookies.get("locale")?.value ?? "";
  const accepted = (req.headers.get("accept-language") ?? "").split(",").map((p) => p.trim().slice(0, 2).toLowerCase());
  const locale: Locale = isLocale(saved) ? saved : (accepted.find(isLocale) as Locale | undefined) ?? defaultLocale;
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
