"use client";
import { RotateCcw } from "lucide-react";

export const INTRO_KEY = "edemdev:intro";

export function ReplayIntro({ href, label }: { href: string; label: string }) {
  return (
    <button type="button" className="mt-4 inline-flex min-h-11 items-center gap-2 motion-reduce:hidden hover:text-harmattan"
      onClick={() => { try { localStorage.removeItem(INTRO_KEY); } catch { /* private mode */ } window.scrollTo(0, 0); window.location.assign(href); }}>
      <RotateCcw size={18} aria-hidden />{label}
    </button>
  );
}
