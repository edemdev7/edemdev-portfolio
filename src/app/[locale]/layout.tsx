import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "../globals.css";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { IntroScript } from "@/components/layout/IntroScript";
import { Providers } from "@/components/motion/Providers";
import { site } from "@/config/site";
import { isLocale, locales } from "@/i18n/config";
import { ui } from "@/i18n/translations";

const anybody = localFont({ src: "../../fonts/anybody.woff2", variable: "--font-anybody", weight: "100 900", declarations: [{ prop: "font-stretch", value: "50% 150%" }], display: "swap" });
const schibsted = localFont({ src: "../../fonts/schibsted-grotesk.woff2", variable: "--font-schibsted", weight: "400 900", display: "swap" });

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#160a30", colorScheme: "dark", viewportFit: "cover" };
export const metadata: Metadata = { metadataBase: new URL(site.url), title: { default: "Edem KPOMACHI, Software Engineer", template: "%s | Edem KPOMACHI" } };

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${anybody.variable} ${schibsted.variable}`} suppressHydrationWarning>
      <head><IntroScript /></head>
      {/* Browser extensions (ColorZilla, Grammarly…) add attributes to <body> before React starts: not a mismatch of ours. */}
      <body suppressHydrationWarning>
        <a href="#main" className="fixed left-3 top-3 z-[100] -translate-y-24 rounded bg-ink px-4 py-3 font-semibold text-night focus:translate-y-0">{ui(locale).skipToContent}</a>
        <Providers header={<Header locale={locale} />}>
          {children}
          <Footer locale={locale} />
        </Providers>
      </body>
    </html>
  );
}
