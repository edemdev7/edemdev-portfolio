import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { IntroScript } from "@/components/layout/IntroScript";
import { Providers } from "@/components/motion/Providers";
import { site } from "@/config/site";
import { fontVariables } from "@/fonts";
import { defaultLocale, isLocale, locales } from "@/i18n/config";
import { ui } from "@/i18n/translations";

// `dynamicParams = false` here would also close the articles published after the build: each fixed page sets it instead.
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#160a30", colorScheme: "dark", viewportFit: "cover" };
export const metadata: Metadata = { metadataBase: new URL(site.url), title: { default: "Edem KPOMACHI, Software Engineer", template: "%s | Edem KPOMACHI" } };

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  // An address such as /package.json reaches this layout with a strange language: its page answers 404, dressed in French.
  const { locale: asked } = await params, locale = isLocale(asked) ? asked : defaultLocale;
  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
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
