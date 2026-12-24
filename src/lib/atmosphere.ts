import type { CameraRig } from "./camera";

/** Deterministic randomness: the same evening for everyone. */
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mod = (a: number, n: number) => ((a % n) + n) % n;

function fit(canvas: HTMLCanvasElement, rig: CameraRig, scale: number, share = 1) {
  const w = Math.max(1, Math.round(rig.view.w * scale)), h = Math.max(1, Math.round(rig.view.h * share * scale));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

/**
 * Sunlight on the lagoon. Glints lie on a real water plane seen by the same camera, so they stream towards the viewer
 * when it moves forward and spread when it rises.
 */
export function water(canvas: HTMLCanvasElement, rig: CameraRig, small: boolean) {
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(42), DEPTH = 620, NEAR = 11;
  const glints = Array.from({ length: small ? 90 : 170 }, () => {
    const wide = rnd() < 0.3;
    const bell = (rnd() + rnd() + rnd() - 1.5) / 1.5;
    return { a: bell * (wide ? 0.62 : 0.11), z: rnd() ** 1.7 * DEPTH, w: 0.5 + rnd() * 1.3, f: 0.8 + rnd() * 2.2, p: rnd() * 6.28, wide };
  });
  const scale = small ? 0.85 : 0.75, TOP = 0.56; // the canvas starts just above the horizon
  let skip = false;
  return (t: number) => {
    if (small && (skip = !skip)) return; // 30 images per second is plenty for water on a phone
    fit(canvas, rig, scale, 1 - TOP);
    const v = rig.view, f = v.w * v.fov;
    const horizon = v.vy + f * v.tilt, height = 2.9 + v.y * 0.35;
    ctx.setTransform(scale, 0, 0, scale, 0, -v.h * TOP * scale);
    ctx.clearRect(0, v.h * TOP, v.w, v.h);
    for (const warm of [true, false]) {
      ctx.fillStyle = warm ? "#ffe2ae" : "#ff9fb0";
      for (let level = 1; level <= 4; level++) {
        ctx.globalAlpha = level * (warm ? 0.22 : 0.13);
        ctx.beginPath();
        for (const g of glints) {
          if (g.wide === warm) continue;
          const shine = Math.sin(t * g.f + g.p) * 0.5 + 0.5;
          if (Math.ceil(shine * 4) !== level) continue;
          const d = NEAR + mod(g.z - v.z, DEPTH);
          const y = horizon + (f * height) / d;
          if (y > v.h) continue;
          const x = v.vx + f * (g.a * (0.5 + 26 / (d + 26)) + v.pan - v.x / d);
          const rx = Math.min(70, ((f * g.w) / d) * (0.5 + shine * 0.7)), ry = Math.max(0.55, rx * 0.075);
          ctx.moveTo(x + rx, y);
          ctx.ellipse(x, y, rx, ry, 0, 0, 6.29);
        }
        ctx.fill();
      }
    }
  };
}

/** Dust and fireflies hanging in the light, between the camera and the shore. Close ones are out of focus. */
export function dust(canvas: HTMLCanvasElement, rig: CameraRig, small: boolean) {
  const ctx = canvas.getContext("2d")!;
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 48;
  const s = sprite.getContext("2d")!, light = s.createRadialGradient(24, 24, 0, 24, 24, 24);
  light.addColorStop(0, "rgba(255,226,170,1)"); light.addColorStop(0.35, "rgba(255,180,105,.5)"); light.addColorStop(1, "rgba(255,150,90,0)");
  s.fillStyle = light; s.fillRect(0, 0, 48, 48);
  const rnd = seeded(7), DEPTH = 170;
  const motes = Array.from({ length: small ? 13 : 30 }, () => ({ x: rnd() * 120 - 60, y: rnd() * 40 - 27, z: rnd() * DEPTH, r: 0.16 + rnd() * 0.3, p: rnd() * 6.28, f: 0.3 + rnd() * 0.8 }));
  const scale = 0.5;
  let skip = false;
  return (t: number) => {
    if (small && (skip = !skip)) return;
    fit(canvas, rig, scale);
    const v = rig.view, f = v.w * v.fov;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, v.w, v.h);
    ctx.globalCompositeOperation = "lighter";
    for (const q of motes) {
      const d = 16 + mod(q.z - v.z, DEPTH);
      const x = v.vx + f * ((q.x + Math.sin(t * 0.21 * q.f + q.p) * 5 - v.x) / d + v.pan);
      const y = v.vy + f * ((q.y + Math.sin(t * 0.33 * q.f + q.p * 2) * 2.4 + v.y) / d + v.tilt);
      const r = (f * q.r) / d;
      ctx.globalAlpha = Math.min(1, (d - 16) / 24) * Math.min(1, (16 + DEPTH - d) / 40) * (0.32 + 0.38 * Math.sin(t * q.f + q.p)) * (r > 22 ? 0.35 : 1);
      if (ctx.globalAlpha > 0.02 && r < 60) ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
  };
}
