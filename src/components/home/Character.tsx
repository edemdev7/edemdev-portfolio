"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import { rig as parts, type Box } from "@/data/rig";
import type { CameraRig } from "@/lib/camera";
import { createHead, headCanvasBox } from "@/lib/head";
import { afterIntro } from "@/lib/idle";
import { arrivalLens } from "@/lib/passage";

const at = ([l, t, w, h]: Box) => ({ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` });
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = (v: number, max = 1) => Math.max(-max, Math.min(max, v));
const sizes = "(max-width: 899px) 125vw, 60vw";

/** How far the head turns, in radians: about 21° to the side, 9° up or down. */
const TURN = { yaw: 0.37, pitch: 0.16 };

/**
 * Edem, alive: he breathes, blinks, shifts his weight, and looks at the mouse with his eyes first, then his whole head,
 * which turns in volume (lib/head.ts). On a phone he looks around by himself. The single flat picture is shown first;
 * the layers replace it once they are all decoded, and flat layers remain where WebGL 2 is missing.
 */
export function Character({ rig }: { rig: CameraRig | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);

  // The layers wait for the end of the opening shot, or of a page transition, and for a quiet moment, so they never compete with it.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancel = () => {};
    const wait = window.setTimeout(() => { cancel = afterIntro(() => setLoad(true)); }, arrivalLens() ? 1000 : 0);
    return () => { window.clearTimeout(wait); cancel(); };
  }, []);
  useEffect(() => {
    if (!load) return;
    let on = true;
    const imgs = [...root.current!.querySelectorAll<HTMLImageElement>("[data-part] img, img[data-part]")];
    Promise.all(imgs.map((i) => i.decode().catch(() => { throw new Error(i.src); }))).then(() => { if (on) setReady(true); }, () => { /* keep the flat picture */ });
    return () => { on = false; };
  }, [load]);

  useEffect(() => {
    if (!ready || !rig) return;
    const el = root.current!;
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const body = q("[data-body]"), head = q("[data-head]"), shut = q<HTMLImageElement>("[data-shut]"), warm = q("[data-warm]"), cool = q("[data-cool]");
    const iris = [...el.querySelectorAll<HTMLImageElement>("[data-iris]")];
    const small = window.matchMedia("(max-width: 899px)").matches;

    // A fresh canvas each time: a released WebGL context cannot be used again.
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, at(headCanvasBox));
    head.append(canvas);
    const flat = () => { delete el.dataset.volume; };
    const volume = createHead(canvas, { head: q<HTMLImageElement>("[data-skull]"), iris, lashes: q<HTMLImageElement>("[data-lashes]"), shut, jaw: q<HTMLImageElement>("[data-jaw]") }, flat);
    const fit = () => volume?.resize((el.offsetWidth * headCanvasBox[2]) / 100, Math.min(window.devicePixelRatio, small ? 1.75 : 1.5));
    const resize = new ResizeObserver(fit);
    resize.observe(el);
    fit();
    // Drawn once before it replaces the flat layers, so there is never a frame without a head.
    if (volume) { volume.draw({ yaw: 0, pitch: 0, gazeX: 0, gazeY: 0, blink: 0, warm: 0, cool: 0 }); el.dataset.volume = ""; }

    const eye = { x: 0, y: 0 }, neck = { x: 0, y: 0 }, glance = { x: 0, y: 0 };
    let nextGlance = 0, nextBlink = 0, blink = 0, lid = 0, lit = 0;
    const off = rig.onFrame((t, dt) => {
      if (!lit) { nextGlance = t + 2; nextBlink = t + 1.4; }
      lit = Math.min(1, lit + dt / 1.5);
      // A person does not stare: now and then the eyes go somewhere else, more often without a mouse to follow.
      if (t > nextGlance) {
        const rest = Math.random() < (rig.hasPointer ? 0.74 : 0.4);
        const from = glance.x;
        glance.x = rest ? 0 : (Math.random() * 2 - 1) * (rig.hasPointer ? 0.3 : 0.95);
        glance.y = rest ? 0 : (Math.random() * 2 - 1) * 0.45;
        nextGlance = t + (rest ? 2 + Math.random() * 3 : 1 + Math.random() * 1.8);
        if (Math.abs(glance.x - from) > 0.5) nextBlink = Math.min(nextBlink, t + 0.05); // big turns come with a blink
      }
      // On a computer he stands on the right of the frame, so "in front of him" is there too.
      const lookX = clamp((rig.hasPointer && !small ? (rig.aim.x - 0.45) * 1.05 : 0) + glance.x);
      const lookY = clamp((rig.hasPointer && !small ? rig.aim.y + 0.25 : 0) + glance.y);
      neck.x = damp(neck.x, lookX, 2.4, dt); neck.y = damp(neck.y, lookY, 2.4, dt);
      // The eyes jump to the target, then come back to the middle as the head catches up.
      eye.x = damp(eye.x, clamp((lookX - neck.x) * 1.5 + lookX * 0.34), 16, dt); eye.y = damp(eye.y, clamp((lookY - neck.y) * 1.4 + lookY * 0.3), 16, dt);
      if (t > nextBlink) { blink = 0.13; nextBlink = t + (Math.random() < 0.16 ? 0.28 : 2.4 + Math.random() * 3.6); }
      blink -= dt;
      lid = damp(lid, blink > 0 ? 1 : 0, 42, dt);

      const breath = Math.sin(t * 1.38), weight = Math.sin(t * 0.29);
      const yaw = (neck.x + weight * 0.05) * TURN.yaw, pitch = (neck.y + breath * 0.03) * TURN.pitch;
      body.style.transform = `translate3d(${(neck.x * 0.22).toFixed(3)}%,0,0) rotate(${(weight * 0.22).toFixed(3)}deg) scale(${(1 + breath * 0.0016 - Math.abs(neck.x) * 0.006).toFixed(5)},${(1 + breath * 0.0052).toFixed(5)})`;
      const inVolume = "volume" in el.dataset;
      const slide = inVolume ? 0.3 : 0.55, tilt = inVolume ? 0.9 : 0.85;
      head.style.transform = `translate3d(${(neck.x * slide + weight * 0.2).toFixed(3)}%,${(-breath * 0.3 + (inVolume ? 0 : neck.y * 0.35)).toFixed(3)}%,0) rotate(${(neck.x * tilt + weight * 0.4 + Math.sin(t * 0.47 + 1) * 0.22).toFixed(3)}deg)`;

      // The edge light leans towards the side the visitor is on, over a slow flicker of the evening.
      const w = lit * (0.28 + rig.aim.x * 0.22 + Math.sin(t * 0.55) * 0.08), c = lit * (0.16 - rig.aim.x * 0.16 + Math.sin(t * 0.43 + 2) * 0.06);
      warm.style.opacity = w.toFixed(3);
      cool.style.opacity = c.toFixed(3);
      if (inVolume) volume!.draw({ yaw, pitch, gazeX: eye.x * 0.03, gazeY: eye.y * 0.05, blink: lid, warm: Math.max(0, w) * 0.8, cool: Math.max(0, c) * 0.8 });
      else {
        iris.forEach((i) => { i.style.transform = `translate3d(${(eye.x * 19).toFixed(2)}%,${(eye.y * 9).toFixed(2)}%,0)`; });
        shut.style.opacity = lid.toFixed(2);
      }
    });
    return () => { off(); resize.disconnect(); volume?.destroy(); canvas.remove(); flat(); };
  }, [ready, rig]);

  const { full } = profile.images;
  const img = { alt: "", draggable: false } as const;
  return (
    <div ref={root} className="hero-man" data-z="100" data-ready={ready || undefined}>
      <Image src={full.src} width={full.width} height={full.height} {...img} priority quality={82} sizes={sizes} className="flat" />
      {load && (
        <div className="parts">
          <div data-body data-part><Image src={parts.body} width={full.width} height={full.height} {...img} loading="eager" quality={82} sizes={sizes} /></div>
          <div data-head>
            {/* eslint-disable @next/next/no-img-element -- small layers, already at their final size */}
            <img src={parts.head.src} {...img} data-part data-skull style={at(parts.head.box)} />
            <img src={parts.jaw.src} {...img} data-part data-jaw hidden />
            {parts.eyes.map((e) => <span key={e.src} style={{ ...at(e.box), clipPath: e.clip }}><img src={e.src} {...img} data-part data-iris style={at(e.iris)} /></span>)}
            <img src={parts.lashes} {...img} data-part data-lashes style={at(parts.face)} />
            <img src={parts.shut} {...img} data-part data-shut style={{ ...at(parts.face), opacity: 0 }} />
          </div>
          <img src={parts.warm} {...img} data-part data-warm className="wrap" style={{ opacity: 0 }} />
          <img src={parts.cool} {...img} data-part data-cool className="wrap" style={{ opacity: 0 }} />
        </div>
      )}
      <img src={parts.backlit} {...img} className="backlit wrap" loading="lazy" />
    </div>
  );
}
