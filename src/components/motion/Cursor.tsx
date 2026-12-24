"use client";
import gsap from "gsap";
import { useEffect, useRef } from "react";

/** A quiet ring that follows the real cursor, which stays visible. Mouse only. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY);
      el.dataset.on = "true";
      el.dataset.hot = String(!!(e.target as Element).closest?.("a, button, [role=tab]"));
    };
    const leave = () => { el.dataset.on = "false"; };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); gsap.killTweensOf(el); };
  }, []);
  return <div ref={ref} className="cursor" aria-hidden />;
}
