import gsap from "gsap";

/**
 * A small film camera for flat artwork.
 *
 * Each plane (an element with data-z) stands at a distance from the camera. Every frame, the camera's position and
 * lens are projected onto all planes, so near things sweep past while the sun barely moves. Units: the main subject
 * stands at 100, the far shore at 900.
 *
 *   x, y, z  position: truck, crane, dolly        pan, tilt  aim
 *   fov      lens. Dolly in while fov drops and the background recedes behind a subject that keeps its size
 *   roll     horizon tilt, in degrees
 */
export type Lens = { x: number; y: number; z: number; fov: number; pan: number; tilt: number; roll: number };
export const REST: Lens = { x: 0, y: 0, z: 0, fov: 1, pan: 0, tilt: 0, roll: 0 };

type Plane = { el: HTMLElement; z: number; ref: number; pass: boolean; sway: number; drift: number; bob: number; spin: number; phase: number; hidden: boolean };
export type View = Lens & { w: number; h: number; vx: number; vy: number };
type Frame = (time: number, dt: number, rig: CameraRig) => void;
type Options = {
  stage: HTMLElement;
  /** Receives the roll. Defaults to the stage. */
  world?: HTMLElement | null;
  /** Vanishing point, as a share of the stage. */
  vp: { x: number; y: number };
  /** Distance the camera orbits around. Infinity keeps the horizon still. */
  pivot?: number;
  handheld?: number;
  reach?: { x: number; y: number };
  scroll?: { z: number; y: number };
  onSlow?: () => void;
  /** Top of the stage in the page, when it cannot be measured because the stage is sticky. */
  top?: number;
};

const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const num = (el: HTMLElement, key: string) => Number(el.dataset[key] ?? 0);

export class CameraRig {
  /** Written by timelines. Breathing, pointer and scroll are added on top, so they never fight an animation. */
  lens: Lens = { ...REST };
  /** Pointer position over the page, -1 to 1, smoothed. */
  aim = { x: 0, y: 0 };
  hasPointer = false;
  view: View;
  playing = false;

  private planes: Plane[] = [];
  private frames = new Set<Frame>();
  private goal = { x: 0, y: 0 };
  private life = 0; // 0 → 1: how much handheld movement is mixed in
  private lifeGoal = 1;
  private scrolled = 0;
  private scrollGoal = 0;
  private top = 0;
  private visible = false;
  private clock = 0;
  private slow = 0;
  private counted = 0;
  private off: (() => void)[] = [];
  private o: Required<Omit<Options, "onSlow" | "world" | "top">> & Pick<Options, "onSlow" | "world" | "top">;

  constructor(options: Options) {
    this.o = { pivot: Infinity, handheld: 1, reach: { x: 3.4, y: 1.4 }, scroll: { z: 26, y: 5 }, ...options };
    this.view = { ...REST, w: 1, h: 1, vx: 0, vy: 0 };
    this.measure();
    const { stage } = this.o;

    const resize = new ResizeObserver(() => { this.measure(); this.render(); });
    resize.observe(stage);
    const seen = new IntersectionObserver(([e]) => { this.visible = !!e?.isIntersecting; this.sync(); }, { rootMargin: "40px" });
    seen.observe(stage);
    const hidden = () => this.sync();
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      this.hasPointer = true;
      this.goal.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.goal.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const leave = () => { this.goal.x = 0; this.goal.y = 0; };
    const scroll = () => { this.scrollGoal = gsap.utils.clamp(0, 1.2, (window.scrollY - this.top) / this.view.h); this.sync(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();
    this.scrolled = this.scrollGoal;
    this.off.push(() => resize.disconnect(), () => seen.disconnect(), () => document.removeEventListener("visibilitychange", hidden),
      () => window.removeEventListener("pointermove", move), () => document.documentElement.removeEventListener("pointerleave", leave),
      () => window.removeEventListener("scroll", scroll));
  }

  /** Runs only while the stage is on screen and the tab is active. */
  private sync() {
    const run = this.visible && !document.hidden && this.scrollGoal < 1.2; // at 1.2 a sticky stage is covered by the page
    if (run === this.playing) return;
    this.playing = run;
    this.o.stage.toggleAttribute("data-live", run);
    if (run) gsap.ticker.add(this.tick); else gsap.ticker.remove(this.tick);
  }

  /** All layout reads happen here, on start and on resize, never during a frame. */
  measure() {
    const { stage, vp } = this.o;
    const els = [...stage.querySelectorAll<HTMLElement>("[data-z]")];
    const old = new Map(this.planes.map((p) => [p.el, p]));
    els.forEach((el) => { el.style.transform = "none"; });
    if (this.o.world) this.o.world.style.transform = "none";
    const box = stage.getBoundingClientRect();
    const rects = els.map((el) => el.getBoundingClientRect());
    // A page in transition is scaled: sizes are brought back to layout pixels.
    const k = box.width / stage.offsetWidth || 1, w = box.width / k, h = box.height / k;
    this.top = this.o.top ?? 0;
    if (this.o.top === undefined) for (let el: HTMLElement | null = stage; el; el = el.offsetParent as HTMLElement | null) this.top += el.offsetTop;
    Object.assign(this.view, { w, h, vx: w * vp.x, vy: h * vp.y });
    this.planes = els.map((el, i) => {
      const r = rects[i]!;
      el.style.transformOrigin = `${this.view.vx - (r.left - box.left) / k}px ${this.view.vy - (r.top - box.top) / k}px`;
      const z = el.dataset.z === "far" ? Infinity : Number(el.dataset.z);
      return { el, z, ref: el.dataset.ref ? num(el, "ref") : z, pass: el.dataset.ref !== undefined, sway: num(el, "sway"), drift: num(el, "drift"), bob: num(el, "bob"), spin: num(el, "spin"), phase: i * 1.7, hidden: old.get(el)?.hidden ?? false };
    });
  }

  onFrame(fn: Frame) { this.frames.add(fn); return () => { this.frames.delete(fn); }; }

  /** How far the page has scrolled past the stage, 0 to 1.2, smoothed. */
  get depth() { return this.scrolled; }

  /** Handheld movement fades in after a scripted shot, and out before one. */
  hold(still: boolean) { this.lifeGoal = still ? 0 : 1; }

  private tick = (_: number, delta: number) => {
    const dt = Math.min(delta, 60) / 1000;
    this.clock += dt;
    this.life = damp(this.life, this.lifeGoal, 0.9, dt);
    this.aim.x = damp(this.aim.x, this.goal.x, 2.6, dt);
    this.aim.y = damp(this.aim.y, this.goal.y, 2.6, dt);
    this.scrolled = damp(this.scrolled, this.scrollGoal, 9, dt);
    this.render();
    this.frames.forEach((fn) => fn(this.clock, dt, this));
    // Slow machine: after two seconds of poor frames, ask the scene to lighten itself. Once.
    if (this.counted >= 0 && this.lifeGoal) {
      this.counted++;
      if (delta > 27) this.slow++;
      if (this.counted === 120) { if (this.slow > 70) this.o.onSlow?.(); this.counted = -1; }
    }
  };

  render() {
    const { lens: L, view: v, aim, clock: t, life, scrolled: s, o } = this;
    const hand = o.handheld * life;
    // Without a mouse the camera drifts further by itself, so a phone gets a living shot too.
    const auto = this.hasPointer ? 0.35 : 1;
    v.x = L.x + aim.x * o.reach.x * life + (Math.sin(t * 0.23) * 1.5 + Math.sin(t * 0.61 + 1) * 0.32) * hand * auto;
    v.y = L.y - aim.y * o.reach.y * life + (Math.sin(t * 0.31 + 2) * 0.55 + Math.sin(t * 0.83) * 0.12) * hand * auto + s * o.scroll.y;
    v.z = L.z + Math.sin(t * 0.19 + 4) * 1.6 * hand + s * o.scroll.z;
    v.fov = L.fov;
    v.roll = L.roll + Math.sin(t * 0.27 + 5) * 0.14 * hand;
    const reach = o.pivot - v.z;
    v.pan = L.pan + (Number.isFinite(reach) ? v.x / reach : 0);
    v.tilt = L.tilt - (Number.isFinite(reach) ? v.y / reach : 0);

    const f = v.w * v.fov;
    for (const p of this.planes) {
      const d = p.z - v.z;
      if (p.pass) {
        const gone = d < 5;
        if (gone !== p.hidden) { p.hidden = gone; p.el.style.visibility = gone ? "hidden" : "visible"; }
        if (gone) continue;
        // Blurred things in front of the lens: they swell out of nowhere, then vanish as the camera goes through.
        p.el.style.opacity = String(gsap.utils.clamp(0, 1, Math.min((d - 5) / 26, (p.ref * 1.75 - d) / (p.ref * 0.6))));
      }
      const far = !Number.isFinite(d);
      const scale = far ? v.fov : (p.ref / d) * v.fov;
      let x = f * (v.pan - (far ? 0 : v.x / d));
      let y = f * (v.tilt + (far ? 0 : v.y / d));
      if (p.drift) x += Math.sin(t * 0.05 * Math.sign(p.drift) + p.phase) * Math.abs(p.drift) * v.w * 0.01;
      if (p.bob) y += Math.sin(t * 0.9 + p.phase) * p.bob;
      const turn = (p.sway ? (Math.sin(t * 0.7 + p.phase) + Math.sin(t * 1.63 + p.phase) * 0.4) * p.sway : 0) + (p.spin ? t * p.spin : 0);
      p.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})${turn ? ` rotate(${turn.toFixed(3)}deg)` : ""}`;
    }
    if (o.world) o.world.style.transform = `rotate(${v.roll.toFixed(3)}deg)`;
  }

  destroy() {
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf(this.lens);
    this.off.forEach((fn) => fn());
    this.frames.clear();
    this.planes.forEach((p) => { p.el.style.transform = ""; p.el.style.transformOrigin = ""; p.el.style.visibility = ""; p.el.style.opacity = ""; });
    if (this.o.world) this.o.world.style.transform = "";
    this.o.stage.removeAttribute("data-live");
    this.playing = false;
  }
}
