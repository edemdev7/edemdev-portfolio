"use client";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, m } from "framer-motion";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";
import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_KEY } from "@/components/layout/ReplayIntro";
import { TLink } from "@/components/motion/TLink";
import { profile } from "@/data/profile";
import { menu, section, skyGradient, type Section } from "@/data/sections";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { dust, water } from "@/lib/atmosphere";
import { CameraRig, REST, type Lens } from "@/lib/camera";
import { whenIdle } from "@/lib/idle";
import { arrivalLens } from "@/lib/passage";
import { Character } from "./Character";
import { HomeWorld } from "./HomeWorld";

gsap.registerPlugin(useGSAP, SplitText, CustomEase);
/** A camera on rails: slow to leave, long to settle. */
CustomEase.create("rails", "M0,0 C0.22,0 0.2,0.42 0.36,0.68 0.52,0.93 0.72,1 1,1");

const root = () => document.documentElement;
const SMALL = "(max-width: 899px)";
/** Where the camera rests once the menu is open: a little to the right, so the shore slides behind Edem. */
const MENU: Partial<Lens> = { x: 3.2, y: 0.8, z: 7, fov: 1, roll: 0 };

/**
 * Three states, held in html[data-intro]:
 *   play  → the opening shot      title → poster with the start button      (none) → main menu
 */
export function HomeStage({ locale }: { locale: Locale }) {
  const d = ui(locale), home = section("home");
  const ref = useRef<HTMLElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const [rig, setRig] = useState<CameraRig | null>(null);
  const [hover, setHover] = useState<Section | null>(null);
  const [live, setLive] = useState(false);

  const { contextSafe: later } = useGSAP((_, contextSafe) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const small = window.matchMedia(SMALL).matches;
    const q = gsap.utils.selector(ref);
    let cam: CameraRig | null = null, split: SplitText | null = null;
    const playing = root().dataset.intro === "play";
    const from = arrivalLens();

    const setup = contextSafe!(() => {
      cam = new CameraRig({
        stage: q<HTMLElement>(".cam")[0]!, world: q<HTMLElement>(".world")[0]!, pivot: 100,
        vp: { x: small ? 0.5 : 0.725, y: 0.62 }, handheld: small ? 1.25 : 1,
        scroll: { z: small ? 30 : 22, y: small ? 5 : -6.5 }, top: 0,
        onSlow: () => { ref.current?.setAttribute("data-lite", ""); },
      });
      const canvas = (s: string) => q<HTMLCanvasElement>(s)[0]!;
      cam.onFrame(water(canvas(".water"), cam, small));
      const motes = dust(canvas(".dust"), cam, small);
      // Dust waits for the end of the shot on a phone, and never comes on a machine that struggles.
      cam.onFrame((t) => { if (!ref.current?.hasAttribute("data-lite") && !(small && root().dataset.intro === "play")) motes(t); });
      // Scrolling away, the camera goes down to the lagoon and the sun sets behind Edem.
      const [sun, night, halo, rays, shadow, copy] = [".disc-lift", ".night", ".halo", ".rays", ".exposure", ".stage-copy"].map((s) => q<HTMLElement>(s)[0]!);
      let last = 0;
      cam.onFrame((_t, _dt, { depth }) => {
        if (root().dataset.intro || Math.abs(depth - last) < 0.0015) return;
        last = depth;
        const s = Math.min(1, depth);
        sun!.style.transform = `translateY(${(s * 88).toFixed(2)}%)`;
        night!.style.opacity = (s * s * 0.94).toFixed(3);
        halo!.style.opacity = (1 - s * 0.85).toFixed(3);
        rays!.style.opacity = (0.55 * (1 - s)).toFixed(3);
        shadow!.style.opacity = (s * 0.34).toFixed(3);
        if (!small) { copy!.style.translate = `0 ${(-s * 90).toFixed(1)}px`; copy!.style.opacity = gsap.utils.clamp(0, 1, 1.5 - s * 2.4).toFixed(3); }
      });
      setRig(cam);
      if (from) { Object.assign(cam.lens, from); cam.render(); }
      if (root().dataset.intro !== "play") gsap.to(cam.lens, { ...REST, ...MENU, duration: from ? 1.5 : 2.6, ease: from ? "expo.out" : "rails" });
    }) as () => void;

    const shoot = contextSafe!(() => {
      if (root().dataset.intro !== "play") return; // skipped before it began
      // ---- The opening shot. One camera move from the palm grove to the portrait; light and type are cut to it.
      const k = small ? 0.62 : 1; // same shot, shorter, on a phone
      const film = cam!, L = film.lens;
      Object.assign(L, { x: small ? -5 : -15, y: 6, z: -215, fov: 1.22, roll: small ? -3 : -2.4 });
      film.hold(true);
      film.render();
      const letters = split = new SplitText(q(".name span"), { type: "chars", aria: "none" });
      const [one, two] = [q<HTMLElement>(".n1 > *"), q<HTMLElement>(".n2 > *")];
      const middle = (i: number, n: number) => i - (n - 1) / 2;

      const tl = gsap.timeline({ onComplete: () => { letters.revert(); film.hold(false); root().dataset.intro = "title"; } });
      intro.current = tl;
      tl.set(q(".hero-man"), { opacity: 0 }, 0)
        // 0 s: black. The horizon lights up, then the dark opens along it.
        .fromTo(q(".horizon-line"), { scaleX: 0 }, { scaleX: 1, duration: 0.75, ease: "expo.inOut" }, 0)
        .fromTo(q(".logo-word"), { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, ease: "power2.out" }, 0.05)
        .to(q(".logo-word"), { opacity: 0, scale: 1.12, duration: 0.35, ease: "power2.in" }, 0.72)
        .to(q(".lid-up"), { yPercent: -100, duration: 1.15, ease: "expo.inOut" }, 0.6)
        .to(q(".lid-down"), { yPercent: 100, duration: 1.15, ease: "expo.inOut" }, 0.6)
        .to(q(".horizon-line"), { opacity: 0, duration: 0.5 }, 1.05)
        // Through the palms, low and tilted, levelling out.
        .to(L, { z: 0, duration: 3.1, ease: "rails" }, 0.75)
        .to(L, { x: 0, y: 0, roll: 0, duration: 2.7, ease: "power2.inOut" }, 0.8)
        // Night gives way to dusk while the sun clears the water.
        .fromTo(q(".night"), { opacity: 1 }, { opacity: 0, duration: 1.9, ease: "power1.inOut" }, 0.95)
        .fromTo(q(".exposure"), { opacity: 0.62 }, { opacity: 0, duration: 2, ease: "power1.out" }, 1)
        .fromTo(q(".disc-lift"), { yPercent: 78 }, { yPercent: 0, duration: 2.3, ease: "power2.out" }, 0.9)
        .fromTo(q(".halo"), { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "power1.inOut" }, 1.3)
        .fromTo(q(".rays"), { opacity: 0 }, { opacity: 0.55, duration: 1.6 }, 1.9)
        // Edem, against the light. The lens tightens as the camera closes in: he keeps his size, the shore falls away.
        .to(L, { fov: 1.36, duration: 0.7, ease: "power1.inOut" }, 1.6)
        .to(q(".hero-man"), { opacity: 1, duration: 0.24, ease: "none" }, 2.0)
        .to(L, { fov: 1, duration: 1.7, ease: "power2.inOut" }, 2.25)
        .fromTo(q(".streak"), { opacity: 0, scaleX: 0.2 }, { opacity: 0.85, scaleX: 1, duration: 0.5, ease: "power3.out" }, 2.45)
        .to(q(".streak"), { opacity: 0, scaleX: 1.5, duration: 1, ease: "power2.in" }, 2.95)
        .fromTo(q(".backlit"), { "--sweep": "100%" }, { "--sweep": "0%", duration: 1.05, ease: "power2.inOut" }, 2.6)
        .set(q(".backlit"), { opacity: 0 }, 3.7)
        // The name lands from in front of the lens, then rises from the horizon.
        .fromTo(q(".shade"), { opacity: 0 }, { opacity: 1, duration: 1.1, ease: "power1.inOut" }, 2.4)
        .from(one, { z: 620, rotateY: (i) => middle(i, one.length) * -16, x: (i) => middle(i, one.length) * 90, opacity: 0, duration: 0.85, ease: "expo.out", stagger: { each: 0.055, from: "center" } }, 2.75)
        .from(two, { yPercent: 115, rotateX: -85, opacity: 0, duration: 0.75, ease: "expo.out", stagger: 0.035 }, 3.1)
        .from(q(".stage-sub > *"), { y: 22, opacity: 0, duration: 0.55, ease: "power3.out", stagger: 0.12 }, 3.55)
        .from(q(".start-row"), { y: 18, opacity: 0, duration: 0.5, ease: "power3.out" }, 3.95)
        .fromTo(q(".name"), { "--glint": "130%" }, { "--glint": "-60%", duration: 0.95, ease: "power1.inOut" }, 3.55);
      tl.timeScale(1 / k);
    }) as () => void;

    // In two steps behind the closed curtain, so the page stays responsive while everything is set up.
    let second = 0;
    const cancel = playing ? (() => { const first = window.setTimeout(() => { setup(); second = window.setTimeout(shoot, 0); }, 0); return () => window.clearTimeout(first); })() : from ? (setup(), () => {}) : whenIdle(setup, 600);
    return () => { cancel(); window.clearTimeout(second); split?.revert(); cam?.destroy(); };
  }, { scope: ref });

  useEffect(() => { setLive(!!root().dataset.intro); }, []);

  const finish = useCallback(() => {
    try { localStorage.setItem(INTRO_KEY, "seen"); } catch { /* private mode */ }
    delete root().dataset.intro;
    setLive(false);
  }, []);

  /** From the poster to the menu: one push past the shoulder, and the shot settles on its new axis. */
  const start = later((quick?: boolean) => {
    const q = gsap.utils.selector(ref);
    intro.current?.progress(1).kill();
    intro.current = null;
    finish();
    if (!rig) return;
    const small = window.matchMedia(SMALL).matches;
    gsap.killTweensOf(rig.lens);
    const tl = gsap.timeline();
    if (quick) { tl.to(rig.lens, { ...REST, ...MENU, duration: 1.4, ease: "rails" }); return; }
    tl.to(rig.lens, { fov: 1.13, z: 24, x: -4.5, roll: 1.1, duration: 0.55, ease: "power2.in" }, 0)
      .to(rig.lens, { ...REST, ...MENU, duration: 1.75, ease: "rails" }, 0.55)
      .fromTo(q(".halo"), { opacity: 1 }, { opacity: 1.6, duration: 0.55, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.1);
    if (!small) tl.fromTo(q(".game-menu li"), { x: -90, z: -260, rotateY: 38, opacity: 0 }, { x: 0, z: 0, rotateY: 0, opacity: 1, duration: 0.75, stagger: 0.06, ease: "expo.out", clearProps: "all" }, 0.35);
  });

  /** Skip: straight to the menu. Scrolling or Escape counts as a skip, so nothing ever blocks the page. */
  const skip = useCallback(() => start(true), [start]);
  useEffect(() => {
    if (!live) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };
    const scroll = () => { if (window.scrollY > 60) skip(); };
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("scroll", scroll); };
  }, [live, skip]);

  return (
    <section ref={ref} className="stage" aria-label="Edem KPOMACHI"
      onFocusCapture={(e) => { if (window.scrollY > window.innerHeight * 0.3 && e.target.matches(":focus-visible")) window.scrollTo(0, 0); }}>
      <div className="cam" aria-hidden>
        <div className="world scene">
          <HomeWorld s={home}
            preview={
              /* Pointing at a chapter previews its hour in the sky. */
              <AnimatePresence>
                {hover && <m.div key={hover.id} className="sky" initial={{ opacity: 0 }} animate={{ opacity: 0.86 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} style={{ background: skyGradient(hover) }} />}
              </AnimatePresence>
            }
            character={<Character rig={rig} />} />
        </div>
        <div className="shade" />
        <div className="exposure" />
        <div className="vignette" />
      </div>

      <div className="stage-copy shell">
        <h1 className="name" data-type="roll" aria-label="Edem KPOMACHI"><span className="n1">EDEM</span> <span className="n2">KPOMACHI</span></h1>
        <div className="stage-sub">
          <p className="mid mt-4 text-[clamp(1.35rem,2.1vw,1.9rem)] text-[#ffcf8f]">{profile.title}</p>
          <p className="mt-2 text-lg" lang="en">{profile.tagline}</p>
        </div>
        <div className="intro-only start-row mt-7 flex-wrap items-center gap-4">
          <button type="button" onClick={() => { start(); ref.current?.querySelector<HTMLElement>(".game-menu a")?.focus({ preventScroll: true }); }} data-type="magnet" className="btn btn-solid" lang="en">{d.intro.start}</button>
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

      <div className="curtain" aria-hidden>
        <div className="lid-up" /><div className="lid-down" />
        <span className="horizon-line" />
        <p className="logo-word">EDEMDEV</p>
      </div>
      <button type="button" onClick={skip} className="intro-only btn btn-line !fixed right-5 top-5 z-[70] !min-h-11 bg-night !px-4 !py-2">{d.intro.skip}</button>
    </section>
  );
}
