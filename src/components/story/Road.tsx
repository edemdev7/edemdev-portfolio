"use client";
import gsap from "gsap";
import { useEffect, useRef, type ReactNode } from "react";
import { skyGradient, type Section } from "@/data/sections";

/** Units: metres, more or less. Lamps stand GAP apart; a job is on stage when its lamp is AHEAD of the camera. */
const GAP = 27, AHEAD = 17, EYE = 2.1, LAMP = 5.4, KERB = 3.3;
const FLICKER = [0.8, 0.1, 0.95, 0.2, 1, 0.55];
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

/**
 * Story mode is a drive at night. On a computer the road stays in the frame while the missions go by, and the camera
 * advances with the scroll: one street lamp per mission, lit when its mission comes up. Nothing is pinned, the page
 * scrolls at its own pace. Smaller screens keep the lights on the missions themselves.
 */
export function Road({ s, stops, children }: { s: Section; stops: { id: string; sign: string }[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current!, canvas = el.querySelector("canvas")!, ctx = canvas.getContext("2d")!, shore = el.querySelector<HTMLElement>(".shore")!;
    const story = el.querySelector<HTMLElement>(".story")!;
    const rows = stops.map((x) => document.getElementById(`m-${x.id}`)!);
    const font = getComputedStyle(el.querySelector("h3 span span")!).fontFamily;

    // Lights. A mission stays lit once it has been reached, or passed by a link.
    story.dataset.night = "";
    const litAt: number[] = stops.map(() => -1);
    const eyes = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      (e.target as HTMLElement).dataset.lit = "";
      eyes.unobserve(e.target);
      litAt[rows.indexOf(e.target as HTMLElement)] = performance.now();
    }), { rootMargin: "0px 0px -24% 0px" });
    rows.forEach((r) => eyes.observe(r));

    // One soft light, drawn once and reused for lamps and pools of light.
    const glow = document.createElement("canvas");
    glow.width = glow.height = 128;
    const g = glow.getContext("2d")!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, "#fff4dc"], [0.1, "#ffdca4"], [0.32, "#ff9d5480"], [1, "#ff7a4500"]].forEach(([at, c]) => grad.addColorStop(at as number, c as string));
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);

    let W = 0, H = 0, ratio = 1, vx = 0, track: [number, number][] = [], cam = -1e9, aim = 0, look = 0, seen = false, running = false, clock = 0;
    const measure = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W) return;
      ratio = Math.min(window.devicePixelRatio, 1.25);
      canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
      vx = story.getBoundingClientRect().left * 0.56;
      const y = window.scrollY, box = el.getBoundingClientRect();
      track = [[box.top + y - H, -26],
        ...rows.map((r, i): [number, number] => { const b = r.getBoundingClientRect(); return [b.top + y + Math.min(b.height / 2, 190) - H * 0.52, i * GAP]; }),
        [box.bottom + y, rows.length * GAP + 12]];
    };
    const place = () => {
      const y = window.scrollY;
      let i = 1;
      while (i < track.length - 1 && y > track[i]![0]) i++;
      const [a, from] = track[i - 1]!, [b, to] = track[i]!;
      return from + (to - from) * gsap.utils.clamp(0, 1, (y - a) / Math.max(1, b - a));
    };

    const draw = (_: number, delta: number) => {
      if (!W) return;
      const dt = Math.min(delta, 60) / 1000, now = performance.now();
      clock += dt;
      const goal = place();
      cam = Math.abs(goal - cam) > 400 ? goal : damp(cam, goal, 5, dt);
      look = damp(look, aim, 2.4, dt);
      const cx = Math.sin(clock * 0.23) * 0.22 + look * 0.5, eye = EYE + Math.sin(clock * 0.41) * 0.05, hy = H * 0.5, f = H * 0.98;
      const X = (x: number, z: number) => vx + (f * (x - cx)) / z, Y = (y: number, z: number) => hy + (f * (eye - y)) / z;
      shore.style.transform = `translate3d(${(-cx * 7).toFixed(2)}px,0,0) scale(${(1 + (cam + 26) * 0.0009).toFixed(4)})`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);

      ctx.fillStyle = "#1f0f45";
      ctx.beginPath(); ctx.moveTo(vx, hy); ctx.lineTo(X(KERB - 0.5, 1.4), Y(0, 1.4)); ctx.lineTo(X(-KERB + 0.5, 1.4), Y(0, 1.4)); ctx.fill();
      ctx.fillStyle = "#ffcf8f";
      for (let k = Math.ceil((cam + 1.5) / 6); k * 6 - cam < 120; k++) {
        const a = Math.max(1.5, k * 6 - cam), b = a + 2.4;
        ctx.globalAlpha = gsap.utils.clamp(0, 0.85, (120 - a) / 90);
        ctx.beginPath(); ctx.moveTo(X(-0.07, b), Y(0, b)); ctx.lineTo(X(0.07, b), Y(0, b)); ctx.lineTo(X(0.07, a), Y(0, a)); ctx.lineTo(X(-0.07, a), Y(0, a)); ctx.fill();
      }

      // From the horizon to the lens. Even posts stand on the left and carry a mission, odd ones answer on the right.
      for (let k = Math.min(rows.length * 2 + 5, Math.floor((cam + 130) / (GAP / 2))); k >= -3; k--) {
        const z = AHEAD + (k * GAP) / 2 - cam;
        if (z < 2.2 || z > 128) continue;
        const stop = k % 2 === 0 ? k / 2 : -1, side = k % 2 === 0 ? -1 : 1, at = stop >= 0 ? litAt[stop] : undefined;
        const age = at !== undefined && at >= 0 ? (now - at) / 90 : -1, on = age < 0 ? 0 : age < FLICKER.length ? FLICKER[Math.floor(age)]! : 1;
        const x = X(side * KERB, z), foot = Y(0, z), top = Y(LAMP, z), hx = X(side * (KERB - 1.5), z), u = f / z;
        // Posts on the right would run behind the missions: they fade earlier.
        const near = gsap.utils.clamp(0, 1, side < 0 ? (z - 4) / 4 : (z - 17) / 10);
        if (!near) continue;
        ctx.globalAlpha = near * gsap.utils.clamp(0, 1, (128 - z) / 60);
        if (on) {
          const alpha = ctx.globalAlpha;
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = alpha * on * 0.5;
          ctx.drawImage(glow, hx - u * 2.5, foot - (u * 2.6 * eye) / z - 2, u * 5, (u * 5.2 * eye) / z + 4);
          const beam = ctx.createLinearGradient(0, top, 0, foot);
          beam.addColorStop(0, "#ffc27a66"); beam.addColorStop(1, "#ff8a4500");
          ctx.globalAlpha = alpha * on * 0.55;
          ctx.fillStyle = beam;
          ctx.beginPath(); ctx.moveTo(hx - u * 0.12, top); ctx.lineTo(hx + u * 0.12, top); ctx.lineTo(hx + u * 1.7, foot); ctx.lineTo(hx - u * 1.7, foot); ctx.fill();
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = alpha;
        }
        ctx.strokeStyle = on ? "#3b1d6b" : "#2b1558";
        ctx.lineWidth = Math.max(1, u * 0.1);
        ctx.beginPath(); ctx.moveTo(x, foot); ctx.lineTo(x, top + u * 0.25); ctx.quadraticCurveTo(x, top - u * 0.06, x + (hx - x) * 0.25, top - u * 0.06); ctx.lineTo(hx, top - u * 0.06); ctx.stroke();
        ctx.fillStyle = on ? "#fff2d6" : "#6a4a8f";
        ctx.fillRect(Math.min(hx, hx - side * u * 0.05) - u * 0.24, top - u * 0.03, u * 0.48, Math.max(1, u * 0.1));
        if (on) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= on; ctx.drawImage(glow, hx - u * 1.7, top - u * 1.7, u * 3.4, u * 3.4); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = near * gsap.utils.clamp(0, 1, (128 - z) / 60); }
        const size = u * 0.62;
        if (stop >= 0 && stop < stops.length && size > 6) {
          const w = u * 2.05, h = u * 0.9, sy = Y(3.5, z), sx = x + u * 0.12;
          ctx.fillStyle = on ? "#ff5d94" : "#2b1558"; ctx.fillRect(sx, sy, w, h);
          ctx.fillStyle = on ? "#0d0420" : "#b9a3d6"; ctx.font = `850 ${size.toFixed(1)}px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(stops[stop]!.sign, sx + w / 2, sy + h * 0.54, w * 0.88);
        }
      }
      ctx.globalAlpha = 1;
    };

    const sync = () => { const run = seen && !document.hidden && W > 0; if (run === running) return; running = run; if (run) gsap.ticker.add(draw); else gsap.ticker.remove(draw); };
    const size = new ResizeObserver(() => { measure(); sync(); });
    size.observe(el);
    const view = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; if (seen) measure(); sync(); });
    view.observe(el);
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") aim = (e.clientX / window.innerWidth) * 2 - 1; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", sync);
    return () => {
      gsap.ticker.remove(draw);
      eyes.disconnect(); size.disconnect(); view.disconnect();
      window.removeEventListener("pointermove", move); window.removeEventListener("resize", measure); document.removeEventListener("visibilitychange", sync);
    };
  }, [stops]);

  return (
    <div ref={ref} className="road">
      <div className="road-view" aria-hidden>
        <div>
          <div className="sky" style={{ background: skyGradient(s) }} />
          <div className="shore" />
          <canvas />
        </div>
      </div>
      <div className="road-copy shell">{children}</div>
    </div>
  );
}
