"use client";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, m } from "framer-motion";
import gsap from "gsap";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { INTRO_KEY } from "@/components/layout/ReplayIntro";
import { TLink } from "@/components/motion/TLink";
import { profile } from "@/data/profile";
import { menu, skyGradient, type Section } from "@/data/sections";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";

gsap.registerPlugin(useGSAP);
const root = () => document.documentElement;

/**
 * Three states, held in html[data-intro]:
 *   play  → dark screen and logotype      title → poster with the start button      (none) → main menu
 */
export function HomeStage({ locale, behind, front }: { locale: Locale; behind: ReactNode; front: ReactNode }) {
  const d = ui(locale);
  const ref = useRef<HTMLElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const [hover, setHover] = useState<Section | null>(null);
  const [live, setLive] = useState(false);

  const { contextSafe } = useGSAP(() => {
    if (root().dataset.intro !== "play") return;
    const small = window.matchMedia("(max-width: 899px)").matches;
    const q = gsap.utils.selector(ref);
    const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: () => { root().dataset.intro = "title"; } });
    intro.current = tl;
    tl.to(q(".logo-line"), { scaleX: 1, duration: small ? 0.4 : 0.8, ease: "power2.inOut" })
      .fromTo(q(".logo-word"), { yPercent: 105 }, { yPercent: 0, duration: small ? 0.4 : 0.6 }, "-=0.3")
      .to(q(".logo-word"), { fontStretch: "150%", duration: small ? 0.5 : 0.9, ease: "power4.inOut" }, "<0.1")
      .to(q(".curtain-ground"), { opacity: 0, duration: small ? 0.4 : 0.7 }, "+=0.25")
      .to(q(".logo-wrap"), { opacity: 0, duration: 0.35 }, "<");
    if (!small) {
      tl.from(q(".disc"), { yPercent: 55, duration: 1.5 }, "<")
        .from(q(".palm-l"), { x: -220, duration: 1.3 }, "<")
        .from(q(".palm-r"), { x: 220, duration: 1.3 }, "<")
        .from(q(".hero-man"), { y: 130, duration: 1.2 }, "<0.15")
        .from(q(".name span"), { x: -70, opacity: 0, duration: 0.7, stagger: 0.12 }, "<0.45")
        .from(q(".stage-sub"), { opacity: 0, duration: 0.5 }, "<0.35");
    }
  }, { scope: ref });

  useEffect(() => { setLive(!!root().dataset.intro); }, []);

  const finish = useCallback(() => {
    try { localStorage.setItem(INTRO_KEY, "seen"); } catch { /* private mode */ }
    delete root().dataset.intro;
    setLive(false);
  }, []);

  /** Skip: jump straight to the menu. Scrolling or Escape counts as a skip, so nothing ever blocks the page. */
  const skip = useCallback(() => { intro.current?.progress(1).kill(); finish(); }, [finish]);
  useEffect(() => {
    if (!live) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };
    const scroll = () => { if (window.scrollY > 60) skip(); };
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("scroll", scroll); };
  }, [live, skip]);

  const start = contextSafe(() => {
    const q = gsap.utils.selector(ref);
    intro.current?.progress(1).kill();
    const lines = q(".game-menu li");
    gsap.timeline({ onComplete: () => { gsap.set(q(".cam"), { clearProps: "transform" }); } })
      .to(q(".cam"), { scale: 1.16, duration: 0.55, ease: "power2.in" })
      .add(() => { finish(); (q(".game-menu a")[0] as HTMLElement | undefined)?.focus({ preventScroll: true }); })
      .fromTo(lines, { x: -46, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: "power3.out", clearProps: "all" })
      .to(q(".cam"), { scale: 1, duration: 1.1, ease: "power3.out" }, "<");
  });

  return (
    <section ref={ref} className="stage" aria-label="Edem KPOMACHI">
      <div className="cam" aria-hidden>
        <div className="scene">
          {behind}
          {/* Pointing at a chapter previews its hour in the sky. */}
          <AnimatePresence>
            {hover && <m.div key={hover.id} className="sky preview" initial={{ opacity: 0 }} animate={{ opacity: 0.86 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} style={{ background: skyGradient(hover) }} />}
          </AnimatePresence>
          {front}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/scenes/palms-right.svg" alt="" className="palm-r" />
          <Image src={profile.images.full.src} width={profile.images.full.width} height={profile.images.full.height} alt="" priority quality={82} sizes="(max-width: 899px) 110vw, 56vw" className="hero-man" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/scenes/palms-left.svg" alt="" className="palm-l" />
        </div>
        <div className="shade" />
      </div>

      <div className="stage-copy shell">
        <h1 className="name"><span className="n1">EDEM</span> <span className="n2">KPOMACHI</span></h1>
        <div className="stage-sub">
          <p className="mid mt-4 text-[clamp(1.35rem,2.1vw,1.9rem)] text-[#ffcf8f]">{profile.title}</p>
          <p className="mt-2 text-lg" lang="en">{profile.tagline}</p>
        </div>
        <div className="intro-only mt-7 flex-wrap items-center gap-4">
          <button type="button" onClick={start} className="btn btn-solid" lang="en">{d.intro.start}</button>
        </div>
        <nav aria-label={d.nav.menu} className="after-intro game-menu mt-6">
          <ul>
            {menu.map((s, i) => (
              <li key={s.id}>
                <TLink href={`/${locale}${s.path}`} style={{ "--tint": s.accent } as React.CSSProperties}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(s); }} onPointerLeave={() => setHover(null)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setHover(s); }} onBlur={() => setHover(null)}>
                  <span className="num">0{i + 1}</span><span className="label">{s.game}</span><span className="plain">{s.plain[locale]}</span>
                </TLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="curtain">
        <div className="curtain-ground absolute inset-0 bg-night" />
        <div className="logo-wrap relative text-center">
          <p className="overflow-hidden"><span className="logo-word block">EDEMDEV</span></p>
          <span className="logo-line mx-auto mt-2 block h-1 w-[min(72vw,56rem)] origin-center scale-x-0 bg-harmattan" />
          <p className="mt-4 text-lg text-[#ffcf8f]">{d.intro.edition}</p>
        </div>
      </div>
      <button type="button" onClick={skip} className="intro-only btn btn-line !fixed right-5 top-5 z-[70] !min-h-11 bg-night !px-4 !py-2">{d.intro.skip}</button>
    </section>
  );
}
