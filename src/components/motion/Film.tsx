"use client";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import { afterIntro } from "@/lib/idle";

const SHOTS = "[data-lines], [data-wipe], [data-open], [data-travel], [data-zoom], [data-slide], [data-cue]";

/** ScrollTrigger and SplitText arrive once the page is quiet. One observer keeps the marks right when a panel opens. */
let kit: Promise<{ SplitText: typeof import("gsap/SplitText").SplitText }> | undefined;
const load = () => kit ??= Promise.all([import("gsap/ScrollTrigger"), import("gsap/SplitText")]).then(([{ ScrollTrigger }, { SplitText }]) => {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  let timer = 0, height = document.body.offsetHeight;
  new ResizeObserver(() => {
    if (document.body.offsetHeight === height) return;
    height = document.body.offsetHeight;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 260);
  }).observe(document.body);
  return { SplitText };
});

/**
 * Films the content of a page as it scrolls. Pages only carry attributes:
 *
 *   data-lines   text rises line by line            data-zoom    slow push into a picture
 *   data-wipe    wiped in from the left             data-slide   drifts sideways with the scroll
 *   data-cue     replays its CSS light when it comes into view, if it was below the fold
 *   data-open    a picture opens like an iris       data-travel  a row of cards, closing up as the camera tracks along it
 *
 * Nothing is hidden before this runs, and whatever is already on screen is left alone: without script, or with reduced
 * motion, the page is simply complete.
 */
export function Film() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const main = mark.current?.closest("main");
    if (!main?.querySelector(SHOTS) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let on = true, ctx: gsap.Context | undefined;
    const cancel = afterIntro(() => void load().then(({ SplitText }) => {
      if (!on) return;
      ctx = gsap.context((self) => {
        const all = (s: string) => gsap.utils.toArray<HTMLElement>(main.querySelectorAll(s));
        const below = (el: HTMLElement) => el.getBoundingClientRect().top > window.innerHeight * 0.94;
        const once = (trigger: HTMLElement, start = "top 92%") => ({ trigger, start, once: true });

        all("[data-lines]").filter(below).forEach((el) => gsap.timeline({ scrollTrigger: {
          ...once(el, "top 97%"),
          // Split at the last moment: the line breaks are then the ones on screen.
          onEnter: () => self.add(() => {
            const split = new SplitText(el, { type: "lines", mask: "lines", aria: "none" });
            gsap.from(split.lines, { yPercent: 108, duration: 0.95, ease: "expo.out", stagger: 0.075, delay: 0.06, onComplete: () => split.revert() });
          }),
        } }));
        all("[data-wipe]").filter(below).forEach((el) => gsap.from(el, { clipPath: "inset(0% 100% 0% 0%)", x: -24, duration: 0.85, ease: "expo.out", clearProps: "clipPath,transform", scrollTrigger: once(el) }));
        all("[data-open]").filter(below).forEach((el, i) => {
          const tl = gsap.timeline({ scrollTrigger: once(el, "top 90%"), delay: (i % 2) * 0.12 });
          tl.from(el, { clipPath: "inset(24% 20% 24% 20% round 6px)", duration: 1, ease: "expo.inOut", clearProps: "clipPath" }, 0)
            .from(el.querySelectorAll("img"), { scale: 1.3, duration: 1.25, ease: "expo.out", clearProps: "transform" }, 0.05);
        });
        all("[data-cue]").filter(below).forEach((el) => {
          const lights = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
          lights.forEach((a) => { a.pause(); a.currentTime = 0; });
          gsap.timeline({ scrollTrigger: { ...once(el, "top 72%"), onEnter: () => lights.forEach((a) => a.play()) } });
        });
        const scrub = { scrub: 0.7 };
        all("[data-zoom]").forEach((el) => gsap.fromTo(el, { scale: 1 }, { scale: 1.13, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top 25%", end: "bottom top", ...scrub } }));
        all("[data-slide]").forEach((el) => gsap.fromTo(el, { x: () => window.innerWidth * 0.12 }, { x: 0, ease: "none", scrollTrigger: { trigger: el, start: "clamp(top bottom)", end: "clamp(top 45%)", invalidateOnRefresh: true, ...scrub } }));
        all("[data-travel]").filter(below).forEach((el) => {
          const track = { trigger: el, start: "clamp(top bottom)", end: "clamp(top 38%)", invalidateOnRefresh: true, ...scrub };
          gsap.fromTo(el.children, { x: (i: number) => window.innerWidth * (0.06 + i * 0.075) }, { x: 0, ease: "power1.out", scrollTrigger: track });
          // The pictures move less than their frames: windows onto something further away.
          gsap.fromTo(el.querySelectorAll("img"), { scale: 1.24, xPercent: -9 }, { scale: 1, xPercent: 0, ease: "none", clearProps: "transform", scrollTrigger: { ...track, end: "clamp(top 22%)" } });
        });
      }, main);
    }));
    return () => { on = false; cancel(); ctx?.revert(); };
  }, []);
  return <span ref={mark} hidden />;
}
