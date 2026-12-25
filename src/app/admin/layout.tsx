import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import "./admin.css";
import "@/components/blog/article.css";
import { fontVariables } from "@/fonts";

export const viewport: Viewport = { themeColor: "#100a26", colorScheme: "dark" };
export const metadata: Metadata = { title: { default: "Blog Studio", template: "%s | Blog Studio" }, robots: { index: false, follow: false } };

/** A page of its own, apart from the public site: no camera, no transitions, no intro. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={fontVariables} suppressHydrationWarning><body suppressHydrationWarning>{children}</body></html>;
}
