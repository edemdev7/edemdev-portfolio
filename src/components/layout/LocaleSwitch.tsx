"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";

/** Same page, other language. The choice is kept for addresses typed without /fr or /en. */
export function LocaleSwitch({ locale, label }: { locale: Locale; label: string }) {
  const rest = usePathname().split("/").slice(2).join("/");
  return (
    <div className="flex items-center" role="group" aria-label={label}>
      {locales.map((l) => l === locale
        ? <span key={l} aria-current="true" className="mid grid h-11 min-w-9 place-items-center text-[.95rem] underline decoration-accent decoration-[3px] underline-offset-[6px]">{l.toUpperCase()}</span>
        : <Link key={l} href={`/${l}${rest ? `/${rest}` : ""}`} hrefLang={l} lang={l} aria-label={label} onClick={() => { document.cookie = `locale=${l};path=/;max-age=31536000;samesite=lax`; }} className="mid grid h-11 min-w-9 place-items-center text-[.95rem] text-soft hover:text-ink">{l.toUpperCase()}</Link>)}
    </div>
  );
}
