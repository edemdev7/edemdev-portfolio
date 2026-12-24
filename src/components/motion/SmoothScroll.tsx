"use client";
import gsap from "gsap";
import type Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** One Lenis for the whole visit, on mouse devices only: touch screens already scroll smoothly. */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let cancelled = false;
    const tick = (time: number) => { if (!document.hidden) lenis.current?.raf(time * 1000); };
    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis.current = new Lenis({ lerp: 0.14, anchors: true });
      gsap.ticker.add(tick);
    });
    return () => { cancelled = true; gsap.ticker.remove(tick); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  // A new page: forget the momentum of the last one and take its height into account.
  useEffect(() => {
    const id = requestAnimationFrame(() => { lenis.current?.resize(); lenis.current?.scrollTo(window.scrollY, { immediate: true, force: true }); });
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  return null;
}
