import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

/**
 * Living type: what happens to a text under the pointer. LiveType.tsx decides when.
 *
 *   roll     each letter is a drum that turns to its lit face        the name on the home page
 *   glitch   letters lose their shape for half a second              EDEMDEV
 *   swell    letters stretch and light up around the pointer         page titles
 *   wave     colour runs through the word                            section and mission titles
 *   magnet   the element leans towards the pointer                   main buttons
 *
 * A text is only split while it plays. Letters are put back exactly where the browser had drawn them, kerning included,
 * and the original text returns afterwards: nothing on the page ever moves.
 */
export type Effect = { enter(): void; move?(x: number, y: number): void; leave(): void; /** One pass by itself, for a tap. */ tap?(): void; kill(): void };

/** The evening, from the sun to the lagoon. */
const DUSK = ["#ffd28a", "#ff8a3d", "#ff4f94", "#b06bff", "#19d3c5"];

/** Leaves the element as it was written. */
const bare = (el: HTMLElement) => { if (!el.getAttribute("style")) el.removeAttribute("style"); };
const textNodes = (el: Element) => {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out: Text[] = [];
  while (walk.nextNode()) if (walk.currentNode.textContent?.trim()) out.push(walk.currentNode as Text);
  return out;
};
/** Where the words themselves are: a title is often much narrower than its block. */
export const textRects = (el: Element) => textNodes(el).flatMap((n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; });

/** Splits into letters without moving anything. Null when that cannot be guaranteed (mid-animation, or a line would break elsewhere). */
function letters(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  if (!el.offsetWidth || Math.abs(box.width - el.offsetWidth) > 1 || Math.abs(box.height - el.offsetHeight) > 1) return null; // being scaled
  const leaves = [...new Set(textNodes(el).map((n) => n.parentElement!))];
  // Position and advance of every letter as drawn, so with its kerning. The advance runs to the next character on the line.
  const before = textNodes(el).flatMap((n) => {
    const marks = [...n.data].map((c, i) => {
      const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
      const b = r.getBoundingClientRect();
      return { c, x: b.left, w: b.width, y: b.top + b.height / 2 };
    });
    return marks.flatMap((m, i) => { const next = marks[i + 1]; return m.c.trim() ? [{ ...m, advance: next && next.x > m.x && Math.abs(next.y - m.y) < 4 ? next.x - m.x : m.w }] : []; });
  });
  const split = new SplitText(leaves, { type: "words, chars", charsClass: "ch", aria: el.closest("[aria-label]") ? "none" : "auto" });
  const chars = split.chars as HTMLElement[];
  // Another render may have replaced the text meanwhile: then there is nothing of ours left to undo.
  const undo = () => { gsap.killTweensOf(chars); if (chars[0]?.isConnected) split.revert(); };
  if (chars.length !== before.length) { undo(); return null; }
  (split.words as HTMLElement[]).forEach((w) => { w.style.whiteSpace = "nowrap"; });
  const own = chars.map((c) => c.getBoundingClientRect().width);
  chars.forEach((c, i) => { const gap = before[i]!.advance - own[i]!; if (Math.abs(gap) > 0.01) c.style.marginRight = `${gap.toFixed(3)}px`; });
  const after = el.getBoundingClientRect();
  const moved = chars.some((c, i) => { const b = c.getBoundingClientRect(); return Math.abs(b.left - before[i]!.x) > 0.6 || Math.abs(b.top + b.height / 2 - before[i]!.y) > 1.5; });
  if (moved || Math.abs(after.height - box.height) > 0.6 || Math.abs(after.width - box.width) > 0.6) { undo(); return null; }
  return { chars, undo };
}
type Split = NonNullable<ReturnType<typeof letters>>;

/** Shared life of the effects made of letters: split on the way in, restore once back at rest. */
function lettered(el: HTMLElement, play: { in(s: Split): void; out(s: Split, done: () => void): void; move?(s: Split, x: number, y: number): void; set?(s: Split): void }): Effect & { split: () => Split | null } {
  let s: Split | null = null, inside = false;
  const kill = () => { s?.undo(); s = null; };
  return {
    split: () => s,
    enter() { inside = true; if (!s) { s = letters(el); if (s) play.set?.(s); } if (s) play.in(s); },
    move(x, y) { if (s) play.move?.(s, x, y); },
    leave() { inside = false; if (s) play.out(s, () => { if (!inside) kill(); }); },
    kill,
  };
}

function roll(el: HTMLElement): Effect {
  let hot = -1, ready = 0;
  const fx = lettered(el, {
    set({ chars }) {
      const tint = gsap.utils.interpolate(DUSK);
      const half = chars[0]!.offsetHeight / 2;
      chars.forEach((c, i) => {
        c.classList.add("drum");
        c.dataset.c = c.textContent ?? "";
        c.style.setProperty("--lit", tint(i / Math.max(1, chars.length - 1)));
        c.style.setProperty("--half", `${half}px`);
      });
      gsap.set(chars, { rotateX: 0, transformPerspective: 760, transformOrigin: `50% 50% ${-half}px` });
    },
    in({ chars }) {
      hot = -1;
      ready = performance.now() + 620 + chars.length * 42;
      gsap.to(chars, { rotateX: 90, duration: 0.82, ease: "back.out(1.5)", stagger: 0.042, overwrite: true });
    },
    // The letter under the pointer turns once more. The next face is the same, so it can start over unseen.
    move({ chars }, x, y) {
      if (performance.now() < ready) return;
      const i = chars.findIndex((c) => { const p = c.offsetParent!.getBoundingClientRect(); const l = p.left + c.offsetLeft, t = p.top + c.offsetTop; return x >= l && x < l + c.offsetWidth && y >= t && y < t + c.offsetHeight; });
      if (i === hot) return;
      hot = i;
      const c = chars[i];
      if (c && !gsap.isTweening(c)) gsap.fromTo(c, { rotateX: 90 }, { rotateX: 180, duration: 0.7, ease: "back.out(1.3)", onComplete: () => { gsap.set(c, { rotateX: 90 }); } });
    },
    out({ chars }, done) {
      ready = Infinity;
      chars.forEach((c) => { if ((gsap.getProperty(c, "rotateX") as number) > 135) gsap.set(c, { rotateX: (gsap.getProperty(c, "rotateX") as number) - 90 }); });
      gsap.to(chars, { rotateX: 0, duration: 0.7, ease: "power3.inOut", stagger: 0.03, overwrite: true, onComplete: done });
    },
  });
  return { ...fx, tap: () => { fx.enter(); gsap.delayedCall(1.5, fx.leave); } };
}

function wave(el: HTMLElement): Effect {
  const accent = () => el.dataset.tint ?? (getComputedStyle(el).getPropertyValue("--accent").trim() || DUSK[1]!);
  let rest = "";
  const fx = lettered(el, {
    set() { rest = getComputedStyle(el).color; },
    in({ chars }) {
      const each = Math.min(0.03, 0.42 / chars.length);
      gsap.to(chars, { color: accent(), duration: 0.3, stagger: each, overwrite: true });
      gsap.to(chars, { keyframes: { yPercent: [0, -13, 0], easeEach: "sine.inOut" }, duration: 0.5, stagger: each });
    },
    out({ chars }, done) { gsap.to(chars, { color: rest, yPercent: 0, duration: 0.35, stagger: Math.min(0.018, 0.25 / chars.length), overwrite: true, onComplete: done }); },
  });
  return { ...fx, tap: () => { fx.enter(); gsap.delayedCall(1.1, fx.leave); } };
}

function swell(el: HTMLElement): Effect {
  let mid: { x: number; y: number }[] = [], reach = 1, tint: (v: number) => string = () => "", stretch: gsap.QuickToFunc[] = [], sweep: gsap.core.Tween | undefined;
  const at = (chars: HTMLElement[], x: number, y: number) => {
    const o = el.getBoundingClientRect();
    chars.forEach((c, i) => {
      const d = Math.hypot(x - o.left - mid[i]!.x, (y - o.top - mid[i]!.y) * 0.8) / reach, v = d < 1 ? (1 + Math.cos(d * Math.PI)) / 2 : 0;
      stretch[i]!(1 + v * 0.26);
      c.style.color = v > 0.01 ? tint(v) : "";
    });
  };
  const fx = lettered(el, {
    set({ chars }) {
      const o = el.getBoundingClientRect(), css = getComputedStyle(el);
      mid = chars.map((c) => { const b = c.getBoundingClientRect(); return { x: b.left - o.left + b.width / 2, y: b.top - o.top + b.height / 2 }; });
      reach = parseFloat(css.fontSize) * 1.9;
      tint = gsap.utils.interpolate(css.color, css.getPropertyValue("--accent").trim() || DUSK[1]!) as (v: number) => string;
      gsap.set(chars, { transformOrigin: "50% 84%" }); // the baseline: letters grow upwards, like the skyline
      chars.forEach((c) => { c.style.transition = "color .18s linear"; });
      stretch = chars.map((c) => gsap.quickTo(c, "scaleY", { duration: 0.38, ease: "power3.out" }));
    },
    in({ chars }) { if (chars.some((c) => gsap.isTweening(c))) stretch = chars.map((c) => { gsap.killTweensOf(c); return gsap.quickTo(c, "scaleY", { duration: 0.38, ease: "power3.out" }); }); },
    move({ chars }, x, y) { at(chars, x, y); },
    out({ chars }, done) {
      sweep?.kill();
      chars.forEach((c) => { c.style.color = ""; });
      gsap.to(chars, { scaleY: 1, duration: 0.8, ease: "elastic.out(1, .55)", overwrite: true, onComplete: () => { done(); } });
    },
  });
  return { ...fx,
    leave() { fx.leave(); },
    tap() {
      fx.enter();
      const s = fx.split();
      if (!s) return;
      const o = el.getBoundingClientRect(), p = { x: o.left - reach }, y = o.top + (mid[0]?.y ?? 0), end = o.left + Math.max(...mid.map((m) => m.x)) + reach;
      sweep = gsap.to(p, { x: end, duration: 1.1, ease: "sine.inOut", onUpdate: () => at(s.chars, p.x, y), onComplete: fx.leave });
    },
    kill() { sweep?.kill(); fx.kill(); },
  };
}

function glitch(el: HTMLElement): Effect {
  const NOISE = "EDMV0138#/<>{}[]=+", GHOST = 0.5;
  let s: Split | null = null, tl: gsap.core.Timeline | undefined;
  const kill = () => { tl?.kill(); tl = undefined; el.style.textShadow = ""; bare(el); s?.undo(); s = null; };
  const enter = () => {
    if (tl) return;
    s = letters(el);
    if (!s) return;
    const { chars } = s, real = chars.map((c) => c.textContent ?? "");
    chars.forEach((c) => { c.style.width = `${c.getBoundingClientRect().width}px`; c.style.textAlign = "center"; c.style.whiteSpace = "nowrap"; });
    const clock = { t: 0 };
    let frame = -1;
    tl = gsap.timeline({ onComplete: kill }).to(clock, { t: GHOST, duration: GHOST, ease: "none", onUpdate: () => {
      const now = Math.floor(clock.t / 0.042);
      if (now === frame) return;
      frame = now;
      // Letters give way from the left, and find their shape again in the same order.
      chars.forEach((c, i) => { const from = i * 0.044, to = 0.13 + i * 0.048; c.textContent = clock.t >= from && clock.t < to ? gsap.utils.random(NOISE.split("")) : real[i]!; });
      const g = (1 - clock.t / GHOST) * 2.6 * (now % 3 === 2 ? -0.6 : 1);
      el.style.textShadow = `${g.toFixed(1)}px 0 #ff3e8ac0, ${(-g).toFixed(1)}px 0 #19d3c5c0`;
    } });
  };
  return { enter, leave() { /* always finishes by itself */ }, tap: enter, kill };
}

function magnet(el: HTMLElement): Effect {
  let box = { x: 0, y: 0, w: 1, h: 1 }, on = false;
  const icon = el.querySelector("svg");
  const clear = () => { gsap.killTweensOf([el, icon].filter(Boolean)); gsap.set([el, icon].filter(Boolean), { clearProps: "transform" }); el.style.width = ""; el.style.whiteSpace = ""; bare(el); };
  return {
    enter() {
      const x = gsap.getProperty(el, "x") as number, y = gsap.getProperty(el, "y") as number, r = el.getBoundingClientRect();
      box = { x: r.left - x + r.width / 2, y: r.top - y + r.height / 2, w: r.width / 2, h: r.height / 2 };
      // Its letters widen on hover: held at its size, the button no longer pushes its neighbours.
      if (!on) { el.style.width = `${r.width}px`; el.style.whiteSpace = "nowrap"; }
      on = true;
    },
    move(x, y) {
      const dx = gsap.utils.clamp(-1, 1, (x - box.x) / box.w), dy = gsap.utils.clamp(-1, 1, (y - box.y) / box.h);
      gsap.to(el, { x: dx * 11, y: dy * 8, duration: 0.4, ease: "power3.out", overwrite: true });
      if (icon) gsap.to(icon, { x: dx * 4, y: dy * 3, duration: 0.5, ease: "power3.out", overwrite: true });
    },
    leave() {
      if (icon) gsap.to(icon, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, .5)", overwrite: true });
      gsap.to(el, { x: 0, y: 0, duration: 0.85, ease: "elastic.out(1, .42)", overwrite: true, onComplete: () => { on = false; clear(); } });
    },
    kill: clear,
  };
}

const effects: Record<string, (el: HTMLElement) => Effect> = { roll, glitch, swell, wave, magnet };
export const effectFor = (el: HTMLElement) => effects[el.dataset.type ?? ""]?.(el);
