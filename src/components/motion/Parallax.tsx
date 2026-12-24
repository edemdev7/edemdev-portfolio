"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Moves children that carry data-depth: with the scroll everywhere, and with the pointer on desktop.
 * Also widens the page title once on arrival. useGSAP reverts it all when the page changes.
 */
export function Parallax({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP((_, contextSafe) => {
    const mm = gsap.matchMedia();
    mm.add({ ok: "(prefers-reduced-motion: no-preference)", fine: "(hover: hover) and (pointer: fine) and (min-width: 900px)" }, (ctx) => {
      const { ok, fine } = ctx.conditions as { ok: boolean; fine: boolean };
      if (!ok) return;
      const title = ref.current!.querySelector("[data-widen]");
      if (title) gsap.from(title, { fontStretch: "60%", duration: 0.9, ease: "power3.out", clearProps: "fontStretch" });
      const layers = gsap.utils.toArray<HTMLElement>("[data-depth]", ref.current);
      if (!fine) return;
      layers.forEach((el) => gsap.to(el, { y: Number(el.dataset.depth) * 160, ease: "none", scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true } }));
      const movers = layers.map((el) => ({ d: Number(el.dataset.depth), to: gsap.quickTo(el, "x", { duration: 0.9, ease: "power2" }) }));
      const move = contextSafe!((e: PointerEvent) => { const k = e.clientX / window.innerWidth - 0.5; movers.forEach(({ d, to }) => to(k * d * -70)); }) as (e: PointerEvent) => void;
      const node = ref.current!;
      node.addEventListener("pointermove", move, { passive: true });
      return () => node.removeEventListener("pointermove", move);
    });
    return () => mm.revert();
  }, { scope: ref });
  return <div ref={ref} className={className}>{children}</div>;
}
