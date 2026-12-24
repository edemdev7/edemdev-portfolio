import type { Metadata } from "next";
import { site } from "@/config/site";
import { locales, type Locale } from "@/i18n/config";

export function pageMetadata(locale: Locale, path: string, title: string, description: string): Metadata {
  const url = `/${locale}${path}`;
  return {
    title: path === "" ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: { ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])), "x-default": `/fr${path}` } },
    openGraph: {
      title, description, url, siteName: site.name, type: "website", locale: locale === "fr" ? "fr_FR" : "en_US",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Edem KPOMACHI, Software Engineer" }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  };
}
