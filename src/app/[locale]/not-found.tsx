"use client";
import { usePathname } from "next/navigation";
import { TLink } from "@/components/motion/TLink";
import { PageScene } from "@/components/scene/Scene";
import { section } from "@/data/sections";
import { ui } from "@/i18n/translations";

export default function NotFound() {
  const locale = usePathname().startsWith("/en") ? "en" : "fr";
  const d = ui(locale).notFound;
  return (
    <main id="main" tabIndex={-1} className="relative grid min-h-svh items-end" style={{ "--ground": "#12062b", "--accent": "#ff5d94" } as React.CSSProperties}>
      <PageScene s={section("experience")} />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-b from-transparent to-ground to-45%" aria-hidden />
      <div className="shell relative pb-24 pt-40"><h1 data-type="swell" className="wide text-[clamp(2.4rem,7vw,6rem)]">{d.title}</h1><p className="mt-4 text-xl">{d.text}</p><TLink href={`/${locale}`} className="btn btn-solid mt-8">{d.back}</TLink></div>
    </main>
  );
}
