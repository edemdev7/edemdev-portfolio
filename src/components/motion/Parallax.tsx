"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type ReactNode } from "react";
import { CameraRig, REST } from "@/lib/camera";
import { whenIdle } from "@/lib/idle";
import { TURN, type Turn } from "@/lib/turn";
import { arrivalLens } from "@/lib/passage";

gsap.registerPlugin(useGSAP);

/**
 * Films the scene of an inner page with the same camera as the home page: it reacts to the pointer on a computer, drifts
 * by itself on a phone, and moves into the scene with the scroll on both. The horizon stays still behind the title.
 */
export function Parallax({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP((_, contextSafe) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = ref.current!.querySelector<HTMLElement>(".scene");
    if (!stage) return;
    const small = window.matchMedia("(max-width: 899px)").matches;
    let cam: CameraRig | null = null;
    const from = arrivalLens();
    const setup = contextSafe!(() => {
      cam = new CameraRig({ stage, vp: { x: 0.5, y: 0.62 }, handheld: small ? 1.1 : 0.7, reach: { x: 4.2, y: 1 }, scroll: { z: small ? 26 : 34, y: 3 } });
      if (!from) return;
      Object.assign(cam.lens, from);
      cam.render();
      gsap.to(cam.lens, { ...REST, duration: 1.25, ease: "expo.out" });
    }) as () => void;
    // After a transition the camera finishes the movement. On a first visit the still picture is already right, so it can
    // wait for a quiet moment.
    const cancel = from ? (setup(), () => {}) : whenIdle(setup, 500);
    // The title opens like a lens. A transform, so the text around it never has to be laid out again.
    const title = ref.current!.querySelector("[data-widen]");
    if (title) gsap.from(title, { scaleX: 0.7, duration: 0.95, ease: "expo.out", transformOrigin: "0 100%", clearProps: "transform" });
    // Skills: another category, another part of town. The camera turns and some windows answer.
    const lights = [...stage.querySelectorAll<HTMLElement>("[data-lights]")];
    const turn = contextSafe!((e: CustomEvent<Turn>) => {
      if (!cam) return;
      gsap.to(cam.lens, { x: (e.detail.at - 0.5) * (small ? 16 : 26), z: 14 + Math.random() * 8, fov: 1.04, duration: 1.5, ease: "power3.inOut", overwrite: true });
      lights[e.detail.light % lights.length]?.animate([{ opacity: 1 }, { opacity: 0.15, offset: 0.2 }, { opacity: 1 }], { duration: 900, easing: "steps(6)" });
    }) as unknown as EventListener;
    if (lights.length) window.addEventListener(TURN, turn);
    return () => { cancel(); window.removeEventListener(TURN, turn); cam?.destroy(); };
  }, { scope: ref });
  return <div ref={ref} className={className}>{children}</div>;
}
