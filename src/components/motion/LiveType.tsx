"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { afterIntro } from "@/lib/idle";
import type { Effect } from "@/lib/type";

type Kit = typeof import("@/lib/type");
type Live = { el: HTMLElement; fx: Effect; zone: HTMLElement | null; rects: { l: number; t: number; r: number; b: number }[]; on: boolean };

/**
 * Listens once for the whole site, and hands the text under the pointer to its effect (lib/type.ts). To bring a text to
 * life, give it data-type="roll | glitch | swell | wave | magnet". With data-type-zone on an ancestor, pointing anywhere
 * in that ancestor plays it: a mission's title answers to its poster.
 *
 * Mouse: on hover. Keyboard: on focus, for links. Touch: a tap plays the effect once; nothing depends on it. Never runs
 * with reduced motion, nor during the opening shot.
 */
export function LiveType() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const known = new Map<HTMLElement, Effect>();
    let kit: Kit | undefined, live: Live | null = null, frame = 0, x = -1, y = -1, target: Element | null = null, off = false;

    const effect = (el: HTMLElement) => { let fx = known.get(el); if (!fx && kit) { fx = kit.effectFor(el); if (fx) known.set(el, fx); } return fx; };
    const find = (from: Element | null) => {
      const hit = from?.closest<HTMLElement>("[data-type], [data-type-zone]");
      if (!hit) return null;
      const zone = hit.closest<HTMLElement>("[data-type-zone]");
      const el = hit.dataset.type ? hit : hit.querySelector<HTMLElement>("[data-type]:not([data-type='magnet'])");
      return el && { el, zone: el.dataset.type === "magnet" ? el : zone };
    };
    const drop = () => { if (live?.on) live.fx.leave(); live = null; };

    /** The pointer may move over the page, or the page under the pointer. */
    const read = () => {
      frame = 0;
      if (html.dataset.intro === "play" || html.dataset.passage) { drop(); return; }
      const hit = find(target);
      if (hit?.el !== live?.el) {
        drop();
        const fx = hit && effect(hit.el);
        if (!hit || !fx) return;
        const o = hit.el.getBoundingClientRect();
        live = { ...hit, fx, on: false, rects: hit.zone ? [] : kit!.textRects(hit.el).map((r) => ({ l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top })) };
      }
      if (!live) return;
      const o = live.el.getBoundingClientRect(), pad = live.on ? 10 : 2;
      const over = live.zone ? live.zone.contains(target) : live.rects.some((r) => x > o.left + r.l - pad && x < o.left + r.r + pad && y > o.top + r.t - pad && y < o.top + r.b + pad);
      if (over && !live.on) { live.on = true; live.fx.enter(); } else if (!over && live.on) { live.on = false; live.fx.leave(); }
      if (live.on) live.fx.move?.(x, y);
    };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; x = e.clientX; y = e.clientY; target = e.target as Element; ask(); };
    const scroll = () => { if (!live) return; target = document.elementFromPoint(x, y); if (live.el.dataset.type === "magnet") drop(); ask(); };
    const out = () => { target = null; ask(); };
    const focus = (e: FocusEvent) => { const el = e.target as HTMLElement; if (el.matches("[data-type='glitch']:focus-visible")) effect(el)?.enter(); };
    let last = "mouse"; // Safari does not say what a click was made with
    const down = (e: PointerEvent) => { last = e.pointerType; };
    const tap = (e: MouseEvent) => {
      if (last === "mouse" || !e.detail) return;
      const el = (e.target as Element).closest<HTMLElement>("[data-type]");
      // A tap on a link already leads somewhere. Only the brand, which stays on screen, answers.
      if (el && (el.dataset.type === "glitch" || !el.closest("a, button"))) effect(el)?.tap?.();
    };
    // Letters are measured in place: a new width starts from the untouched text.
    const reset = () => { live = null; known.forEach((fx) => fx.kill()); known.clear(); };
    let width = window.innerWidth;
    const resize = () => { if (window.innerWidth !== width) { width = window.innerWidth; reset(); } };

    const cancel = afterIntro(() => void Promise.all([import("@/lib/type"), document.fonts.ready]).then(([mod]) => {
      if (off) return;
      kit = mod;
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("scroll", scroll, { passive: true });
      window.addEventListener("resize", resize);
      html.addEventListener("pointerleave", out);
      document.addEventListener("focusin", focus);
      document.addEventListener("click", tap);
      document.addEventListener("pointerdown", down, { passive: true });
    }));
    return () => {
      off = true;
      cancel();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", resize);
      html.removeEventListener("pointerleave", out); document.removeEventListener("focusin", focus); document.removeEventListener("click", tap); document.removeEventListener("pointerdown", down);
      reset();
    };
  }, [pathname]);
  return null;
}
