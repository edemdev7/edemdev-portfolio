"use client";
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Play } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { TLink } from "@/components/motion/TLink";
import { Stars } from "@/components/ui/Stars";

export type CardData = { href: string; number: string; name: string; type: string; pitch: string; poster: string; stars: number; status: string; stack: string };
type Labels = { mission: string; play: string; difficulty: string; stars: string; type: string; status: string; stack: string };

/** The poster lands on the page, breathes with the scroll, and tilts under the pointer. Every fact stays visible, so touch screens lose nothing. */
export function MissionCard({ c, l, big, late }: { c: CardData; l: Labels; big?: boolean; late?: boolean }) {
  const still = useReducedMotion();
  const px = useMotionValue(0), py = useMotionValue(0);
  const spring = { stiffness: 220, damping: 22 };
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), spring), ry = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), spring);
  const frame = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start end", "end start"] });
  const zoom = useTransform(scrollYProgress, [0, 0.75], [1.17, 1]);
  const move = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5); py.set((e.clientY - r.top) / r.height - 0.5);
  };
  return (
    <m.article data-mission data-type-zone className="group">
      <m.div ref={frame} data-frame initial={{ y: 70, rotateX: 22, scale: 1.09 }} whileInView={{ y: 0, rotateX: 0, scale: 1 }} viewport={{ once: true, margin: "0px 0px -60px" }} transition={{ type: "spring", stiffness: 120, damping: 17, delay: late ? 0.16 : 0 }} style={{ transformPerspective: 1200, transformOrigin: "50% 100%" }}>
      <m.div onPointerMove={move} onPointerLeave={() => { px.set(0); py.set(0); }} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }} className="relative overflow-hidden rounded">
        <TLink href={c.href} poster={c.poster} tabIndex={-1} aria-hidden className="block">
          <m.span className="block" style={{ scale: still ? 1 : zoom }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.poster} alt="" width={1200} height={750} loading={big ? undefined : "lazy"} className="w-full transition-transform duration-700 ease-out group-hover:scale-[1.06]" /></m.span>
        </TLink>
        <p className="mid absolute left-0 top-0 rounded-br bg-night px-4 py-2.5 text-lg">{l.mission} {c.number}</p>
      </m.div>
      </m.div>
      <div className="mt-6">
        <h2 data-type="wave" className="wide !text-[clamp(1.9rem,3.4vw,3.2rem)]">{c.name}</h2>
        <p className="mt-3 max-w-[48ch] text-lg">{c.pitch}</p>
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-soft">{l.status}</dt><dd>{c.status}</dd>
          <dt className="text-soft">{l.type}</dt><dd>{c.type}</dd>
          <dt className="text-soft">{l.difficulty}</dt><dd><Stars value={c.stars} label={l.stars} /></dd>
          {c.stack && <><dt className="text-soft">{l.stack}</dt><dd>{c.stack}</dd></>}
        </dl>
        <TLink href={c.href} poster={c.poster} data-type="magnet" className="btn btn-solid mt-6" aria-label={`${l.play}: ${c.name}`}><Play size={18} fill="currentColor" aria-hidden />{l.play}</TLink>
      </div>
    </m.article>
  );
}
