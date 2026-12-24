"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Ambience } from "@/lib/ambience";

const KEY = "edemdev:sound";
const remember = (on: boolean) => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ } };

/** Off by default. A remembered "on" still waits for the visitor's first gesture. */
export function SoundToggle({ labels }: { labels: { on: string; off: string } }) {
  const [on, setOn] = useState(false);
  const engine = useRef<Ambience | null>(null);

  const start = useCallback(async () => {
    try {
      if (!engine.current) { const { Ambience } = await import("@/lib/ambience"); engine.current ??= new Ambience(); }
      await engine.current.start();
      setOn(true);
    } catch { setOn(false); }
  }, []);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    const first = (e: Event) => { if (!(e.target as Element).closest?.("[data-sound]")) void start(); };
    if (saved === "on") window.addEventListener("pointerup", first, { once: true });
    const click = (e: MouseEvent) => { if ((e.target as Element).closest?.("a, button, [role=tab]")) engine.current?.click(); };
    window.addEventListener("click", click);
    return () => { window.removeEventListener("pointerup", first); window.removeEventListener("click", click); engine.current?.stop(); };
  }, [start]);

  const toggle = () => {
    if (on) { engine.current?.stop(); setOn(false); remember(false); } else { void start(); remember(true); }
  };
  return (
    <button type="button" data-sound onClick={toggle} aria-pressed={on} aria-label={on ? labels.off : labels.on} title={on ? labels.off : labels.on} className="grid size-11 place-items-center rounded hover:bg-ink hover:text-night">
      {on ? <Volume2 size={21} aria-hidden /> : <VolumeX size={21} aria-hidden />}
    </button>
  );
}
