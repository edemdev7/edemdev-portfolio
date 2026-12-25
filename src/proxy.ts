import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

/**
 * Public pages: adds the language to addresses that lack one, /about becomes /fr/about or /en/about.
 * Studio: sends visitors without a session cookie to the sign-in page. This only saves a useless page load; the real
 * check is requireAdmin() in lib/admin.ts, against the database.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // A page left open whose session ended: the action answers by itself, and the text being written stays on screen.
    if (req.headers.has("next-action")) return NextResponse.next();
    if (pathname === "/admin/login" || getSessionCookie(req, { cookiePrefix: "edemdev" })) return NextResponse.next();
    const url = new URL("/admin/login", req.url);
    if (pathname !== "/admin") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (isLocale(pathname.split("/")[1] ?? "")) return NextResponse.next();
  const saved = req.cookies.get("locale")?.value ?? "";
  const accepted = (req.headers.get("accept-language") ?? "").split(",").map((p) => p.trim().slice(0, 2).toLowerCase());
  const locale: Locale = isLocale(saved) ? saved : (accepted.find(isLocale) as Locale | undefined) ?? defaultLocale;
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
