import type { ReactNode } from "react";
import { Film } from "@/components/motion/Film";
import { Parallax } from "@/components/motion/Parallax";
import { section, type SectionId } from "@/data/sections";
import type { Locale } from "@/i18n/config";
import { PageScene } from "./Scene";

/** Page wrapper: sets the hour's colours and the title over its scene. */
export function Page({ id, children }: { id: SectionId; children: ReactNode }) {
  const s = section(id);
  return <main id="main" tabIndex={-1} style={{ "--ground": s.ground, "--accent": s.accent } as React.CSSProperties}>{children}<Film /></main>;
}

export function PageHead({ id, locale, intro }: { id: SectionId; locale: Locale; intro?: string }) {
  const s = section(id);
  const same = s.plain[locale].toLowerCase() === s.game.toLowerCase() || s.game.toLowerCase().startsWith(s.plain[locale].toLowerCase());
  return (
    <Parallax className="page-head">
      <PageScene s={s} />
      <div className="veil" aria-hidden />
      <header className="shell relative pb-10 pt-40">
        <h1>
          <span className="wide page-title block" data-widen data-type="swell">{s.game}</span>
          {!same && <span className="mid mt-3 block text-[clamp(1.25rem,2.4vw,2rem)] text-[#ffe3c2]">{s.plain[locale]}</span>}
        </h1>
        {intro && <p className="mt-4 max-w-[56ch] text-lg">{intro}</p>}
      </header>
    </Parallax>
  );
}
