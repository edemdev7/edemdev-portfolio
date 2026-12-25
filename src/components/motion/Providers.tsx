"use client";
import { LazyMotion, MotionConfig } from "framer-motion";
import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { sectionOf, skyGradient } from "@/data/sections";
import { afterIntro } from "@/lib/idle";
import { kindOf, PUSH, setPassage, type Kind } from "@/lib/passage";
import { Cursor } from "./Cursor";
import { LiveType } from "./LiveType";
import { Passage } from "./Passage";
import { SmoothScroll } from "./SmoothScroll";

/** Component animations load once the page is quiet: nothing needs them during the opening shot. */
const features = () => new Promise<void>((resolve) => { afterIntro(resolve); }).then(() => import("framer-motion")).then((mod) => mod.domMax);
type GoFn = (href: string, poster?: string, frame?: Element | null) => void;
const Go = createContext<GoFn>(() => {});
export const useGo = () => useContext(Go);
export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const html = () => document.documentElement;

/** Seconds: the current page leaves, then the next one appears. The whole change stays under 0.9 s. */
const LEAVE = 0.36, ARRIVE = 0.32;
type Trip = { kind: Kind; href: string; poster?: string; card?: Element | null; phase: "leave" | "wait" | "arrive"; tl?: gsap.core.Timeline; timers: number[] };

/**
 * Page transitions. The router does the navigation, so addresses, sharing and the back button behave normally, and the
 * header stays usable throughout: a click during a transition simply changes the destination.
 */
export function Providers({ header, children }: { header: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  const set = useRef<HTMLDivElement>(null);
  const trip = useRef<Trip | null>(null);

  /** Back to rest, whatever was going on. */
  const rest = useCallback(() => {
    const t = trip.current;
    trip.current = null;
    t?.tl?.kill();
    t?.timers.forEach(clearTimeout);
    if (t?.card) (t.card as HTMLElement).style.visibility = "";
    setPassage(null);
    delete html().dataset.passage;
    gsap.set(page.current, { clearProps: "all" });
    gsap.set(set.current!.querySelectorAll(".deep, .before > *, .frond"), { clearProps: "transform,opacity" });
    gsap.set(set.current!.querySelectorAll(".poster, .poster > *"), { clearProps: "all" });
  }, []);

  /** Dresses the set for a destination. */
  const dress = useCallback((href: string) => {
    const el = set.current!, s = sectionOf(href.split("?")[0]!);
    const one = (q: string) => el.querySelector<HTMLElement>(q)!;
    const night = !["home", "about", "contact"].includes(s.id);
    el.dataset.to = s.id;
    const box = one(".scene").offsetHeight, wide = window.innerWidth >= 900, x = s.id === "home" && !wide ? 50 : s.light.x;
    one(".deep").style.transformOrigin = `${s.id === "home" && wide ? 72.5 : 50}% 62%`; // the vanishing point of that page's camera
    for (const [k, v] of Object.entries({ "--ground": s.ground, "--accent": s.accent, "--line": `${box * 0.62}px`, "--sun-x": `${x}%`, "--sun-y": `${(box * s.light.y) / 100}px` })) el.style.setProperty(k, v);
    one("[data-sky]").style.background = skyGradient(s);
    one(".sea").style.background = `linear-gradient(${s.sea[0]}, ${s.sea[1]} 80%)`;
    one(".star-field").style.display = night ? "" : "none";
    const disc = one(".disc");
    disc.className = `disc ${s.light.kind}`;
    Object.assign(disc.style, { left: `${x}%`, top: `${s.light.y}%`, height: `${s.light.size}%` });
    el.querySelectorAll<HTMLElement>(".shore").forEach((x) => { x.style.backgroundImage = `url(/scenes/shore-${night ? "night" : "dusk"}.svg)`; });
    one("[data-place]").textContent = s.game;
    one("[data-hour]").textContent = s.hour;
  }, []);

  /** The page has changed: it appears over its own sky, and its camera finishes the movement. */
  const arrive = useCallback(() => {
    const t = trip.current;
    if (!t || t.phase === "arrive") return;
    const q = gsap.utils.selector(set);
    t.phase = "arrive";
    t.timers.forEach(clearTimeout);
    if (t.kind === "back") { dress(window.location.pathname); html().dataset.passage = "back"; }
    gsap.killTweensOf(page.current);
    gsap.set(page.current, { clearProps: "transform" });
    const tl = gsap.timeline({ onComplete: rest });
    // What was passing in front of the lens carries on by itself; only the wait label and the waves have to leave.
    tl.to(q(".wait"), { opacity: 0, duration: 0.12, overwrite: true }, 0);
    if (t.kind === "slide" || t.kind === "open") tl.set(page.current, { opacity: 1 }, 0).to(q(".poster"), { opacity: 0, duration: 0.24, ease: "power1.inOut" }, 0.06);
    else if (t.kind === "dawn") tl.set(page.current, { opacity: 1 }, 0).to(q(".wave"), { opacity: 0, duration: 0.36, ease: "power1.inOut", overwrite: "auto" }, 0);
    else tl.fromTo(page.current, { opacity: t.kind === "back" ? 0 : gsap.getProperty(page.current, "opacity") }, { opacity: 1, duration: ARRIVE, ease: "power1.out" }, 0);
    // The sky behind follows the camera of the page exactly while one fades into the other.
    gsap.to(q(".deep"), { scale: 1, xPercent: 0, duration: 1.25, ease: "expo.out", overwrite: true });
    tl.to({}, { duration: 0.1 }); // let the last fronds leave the frame
    if (t.tl?.isActive()) tl.add(() => {}, t.tl.duration() - t.tl.time());
    const before = t.tl;
    tl.eventCallback("onComplete", () => { before?.kill(); rest(); });
    t.tl = tl;
  }, [dress, rest]);

  const go = useCallback<GoFn>((href, poster, frame) => {
    const t = trip.current, here = window.location.pathname;
    if (t && t.phase !== "arrive") { // already leaving: the last click wins
      t.href = href;
      if (t.phase === "wait") { dress(href); router.push(href); }
      return;
    }
    if (href.split("?")[0] === here || prefersStill()) { router.push(href); return; }
    if (t) rest();

    const card = poster ? frame?.getBoundingClientRect() : undefined;
    const framed = !!card && card.bottom > 60 && card.top < window.innerHeight - 60;
    const kind = kindOf(here, href.split("?")[0]!, framed), small = window.innerWidth < 900;
    const now: Trip = { kind, href, poster, card: frame, phase: "leave", timers: [] };
    trip.current = now;
    setPassage(kind);
    dress(href);
    html().dataset.passage = kind;
    const q = gsap.utils.selector(set), W = window.innerWidth, H = window.innerHeight;
    const from = window.scrollY + H * 0.56; // the vanishing point, wherever the visitor has scrolled
    gsap.set(page.current, { transformOrigin: `50% ${from}px` });

    const tl = now.tl = gsap.timeline();
    if (kind === "road") {
      // The camera travels along the road: near lamps rush past, the far shore barely moves.
      tl.to(page.current, { x: -W * 0.34, duration: LEAVE, ease: "power2.in" }, 0)
        .to(page.current, { opacity: 0, duration: 0.24, ease: "power1.in" }, 0.11)
        .fromTo(q(".deep"), { xPercent: 26, scale: 1.12 }, { xPercent: 3, scale: PUSH, duration: 0.6, ease: "power2.out" }, 0)
        .fromTo(q(".lamp"), { x: W * 1.1, opacity: 1, scale: (i) => 0.72 + i * 0.3, transformOrigin: "50% 100%" }, { x: -H * 0.6, duration: (i) => 0.62 - i * 0.09, ease: "none", stagger: 0.11 }, 0.02)
        .fromTo(q(".trail"), { x: W, opacity: 0.8 }, { x: -W * 0.9, duration: 0.42, ease: "none", stagger: 0.1 }, 0.1);
    } else if (kind === "dawn") {
      // Day breaks over the page: rose, orange, then the pale light of the sun.
      const cover = (Math.hypot(W, H) * 2.7) / (Math.max(W, H) * 0.6);
      [1, 0.7, 0.28].forEach((size, i) => tl.fromTo(q(".wave")[i]!, { scale: 0, opacity: 1 }, { scale: cover * size, duration: 0.42 + i * 0.12, ease: i < 2 ? "power2.in" : "power1.inOut" }, i * 0.06));
      tl.to(page.current, { scale: 1.06, duration: 0.5, ease: "power2.in" }, 0)
        .set(q(".deep"), { scale: PUSH }, 0);
    } else if (kind === "open" && card && poster) {
      // The card's frame opens to the edges while its picture grows, always in proportion.
      const box = q(".poster")[0] as HTMLElement, img = q(".poster img")[0] as HTMLImageElement, h = img.offsetHeight;
      const w = Math.max(W, h * 1.6);
      img.src = poster;
      (frame as HTMLElement).style.visibility = "hidden"; // it has left the page
      gsap.set(box, { height: h, overflow: "visible", background: "none" });
      gsap.set(img, { position: "absolute", maxWidth: "none", width: w, height: w / 1.6, left: (W - w) / 2, top: (h - w / 1.6) / 2 });
      const move = { duration: 0.52, ease: "power3.inOut" };
      tl.fromTo(box, { opacity: 1, clipPath: `inset(${card.top}px ${W - card.right}px ${h - card.bottom}px ${card.left}px round 4px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)", ...move }, 0)
        .fromTo(img, { scale: card.width / w, x: card.left + card.width / 2 - W / 2, y: card.top + card.height / 2 - h / 2 }, { scale: 1, x: 0, y: 0, ...move }, 0)
        .fromTo(q(".poster .mission-shade"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.22)
        .to(page.current, { opacity: 0, scale: 1.05, duration: 0.34, ease: "power1.in" }, 0);
    } else if (kind === "slide" && poster) {
      const img = q(".poster img")[0] as HTMLImageElement;
      img.src = poster;
      tl.to(page.current, { x: -W * 0.3, duration: 0.46, ease: "power3.inOut" }, 0)
        .fromTo(q(".poster"), { x: W, opacity: 1 }, { x: 0, duration: 0.46, ease: "power3.inOut" }, 0)
        .fromTo(img, { x: -W * 0.3 }, { x: 0, duration: 0.46, ease: "power3.inOut" }, 0)
        .set(q(".poster"), { height: "100%" }, 0);
    } else {
      // Across the horizon: the page goes by, fronds brush the lens, and the next sky is already there.
      tl.to(page.current, { scale: small ? 1.42 : 1.5, duration: LEAVE + 0.04, ease: "power2.in" }, 0)
        .to(page.current, { opacity: 0, duration: 0.25, ease: "power1.in" }, 0.1)
        .fromTo(q(".deep"), { scale: 1 }, { scale: PUSH, duration: 0.55, ease: "power2.out" }, 0)
        .fromTo(q(".flare"), { scaleX: 0.2, scaleY: 0.12, opacity: 0 }, { scaleX: 1, scaleY: 1, opacity: 0.85, duration: 0.3, ease: "power2.in" }, 0.1)
        .to(q(".flare"), { scaleY: 0.3, opacity: 0, duration: 0.36, ease: "power2.out" }, 0.4)
        .fromTo(q(".frond:not(.frond-low)"), { scale: 0.85, x: 0 }, { scale: 3.4, x: -W * 0.82, duration: 0.6, ease: "power1.in", stagger: 0.05 }, 0.02)
        .fromTo(q(".frond-low"), { scale: 0.9, y: H * 0.1 }, { scale: 2.4, y: H * 0.75, duration: 0.5, ease: "power2.in" }, 0.04)
        .to(q(".frond"), { opacity: 1, duration: 0.14 }, 0.03)
        .to(q(".frond"), { opacity: 0, duration: 0.2, ease: "power1.in" }, 0.44);
    }
    const leave = kind === "open" ? 0.52 : kind === "slide" ? 0.46 : kind === "dawn" ? 0.42 : LEAVE;
    tl.add(() => {
      now.phase = "wait";
      router.push(now.href);
      // A slow connection: the light keeps drifting and the destination is announced.
      now.timers.push(window.setTimeout(() => {
        if (kind !== "slide" && kind !== "open") gsap.fromTo(q(".wait"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3 });
        gsap.to(q(".deep"), { scale: PUSH + 0.14, duration: 6, ease: "none", overwrite: "auto" });
      }, 420), window.setTimeout(rest, 8000));
    }, leave);
  }, [dress, rest, router]);

  // Before the first paint of the new page, so it never flashes.
  useIsoLayoutEffect(() => { arrive(); }, [pathname, arrive]);

  // Back and forward buttons: the browser changes the page itself, so only the arrival is played, in the right direction.
  const visited = useRef<{ list: string[]; at: number }>({ list: [], at: -1 });
  const shown = useRef(pathname);
  useEffect(() => {
    const v = visited.current;
    if (v.list[v.at] !== pathname) { v.list = [...v.list.slice(0, v.at + 1), pathname]; v.at = v.list.length - 1; }
    shown.current = pathname;
  }, [pathname]);
  useEffect(() => {
    const pop = (e: PopStateEvent) => {
      const to = window.location.pathname, v = visited.current;
      const forward = v.list[v.at - 1] !== to && v.list[v.at + 1] === to;
      if (v.list[v.at - 1] === to) v.at--; else if (forward) v.at++;
      if (trip.current) rest();
      // iOS already animates its own swipe: once is enough.
      if (to === shown.current || prefersStill() || (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) return;
      trip.current = { kind: "back", href: to, phase: "wait", timers: [window.setTimeout(rest, 3000)] };
      setPassage(forward ? "horizon" : "back");
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [rest]);
  useEffect(() => () => { trip.current?.tl?.kill(); trip.current?.timers.forEach(clearTimeout); }, []);

  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        <Go.Provider value={go}>
          <SmoothScroll />
          {header}
          <div ref={page} className="page">{children}</div>
          <Cursor />
          <LiveType />
          <div ref={set} className="passage" aria-hidden><Passage /></div>
        </Go.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}
