"use client";
import { LazyMotion, MotionConfig } from "framer-motion";
import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { sectionOf, skyGradient, type Section } from "@/data/sections";
import type { Locale } from "@/i18n/config";
import { Cursor } from "./Cursor";
import { SmoothScroll } from "./SmoothScroll";

const features = () => import("framer-motion").then((mod) => mod.domMax);
const Go = createContext<(href: string) => void>(() => {});
export const useGo = () => useContext(Go);
export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Page transition: the sky and the sea of the next page close on the horizon, then open again.
 * The router does the navigation, so addresses, sharing and the back button behave normally.
 */
export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const guard = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const paint = (s: Section) => {
    const q = gsap.utils.selector(root);
    (q(".up")[0] as HTMLElement).style.background = skyGradient(s);
    (q(".down")[0] as HTMLElement).style.background = `linear-gradient(${s.sea[0]}, ${s.sea[1]})`;
    q("[data-hour]")[0]!.textContent = s.hour;
    q("[data-place]")[0]!.textContent = s.game;
  };

  const open = useCallback(() => {
    clearTimeout(guard.current);
    if (!pending.current) return;
    pending.current = false;
    const q = gsap.utils.selector(root);
    gsap.timeline({ onComplete: () => gsap.set(root.current, { visibility: "hidden" }) })
      .to(q(".label"), { opacity: 0, y: -14, duration: 0.18 })
      .to(q(".up"), { yPercent: -101, duration: 0.6, ease: "power3.inOut" }, "<0.05")
      .to(q(".down"), { yPercent: 101, duration: 0.6, ease: "power3.inOut" }, "<");
  }, []);

  const go = useCallback((href: string) => {
    if (pending.current) return;
    if (href.split("?")[0] === window.location.pathname || prefersStill()) { router.push(href); return; }
    pending.current = true;
    paint(sectionOf(href));
    const q = gsap.utils.selector(root);
    gsap.set(root.current, { visibility: "visible" });
    gsap.set(q(".up"), { y: 0, yPercent: -101 });
    gsap.set(q(".down"), { y: 0, yPercent: 101 });
    gsap.timeline({ onComplete: () => router.push(href) })
      .to(q(".up"), { yPercent: 0, duration: 0.42, ease: "power3.inOut" })
      .to(q(".down"), { yPercent: 0, duration: 0.42, ease: "power3.inOut" }, "<")
      .fromTo(q(".label"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.22 }, "-=0.16");
    guard.current = setTimeout(open, 5000); // never leave the visitor behind a closed curtain
  }, [open, router]);

  useEffect(() => { open(); }, [pathname, open]);
  useEffect(() => () => clearTimeout(guard.current), []);

  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        <Go.Provider value={go}>
          <SmoothScroll />
          {children}
          <Cursor />
          <div ref={root} className="horizon" aria-hidden lang={locale}>
            <div className="up" />
            <div className="down" />
            <div className="label"><p className="wide text-[clamp(1.8rem,5vw,4rem)]" data-place /><p className="mt-2 text-xl tabular-nums" data-hour /></div>
          </div>
        </Go.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}
