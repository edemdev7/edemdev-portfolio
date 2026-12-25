"use client";
import { m } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

export type Row = {
  id: string; company: string; role: string; kind: string; period: string; duration: string; place: string; ongoing: boolean;
  left: number; width: number; url?: string; body: ReactNode;
};

/** Every mission sits on a shared calendar and opens in place. ?m=<id> links straight to one. */
export function Timeline({ rows, years, visit }: { rows: Row[]; years: { year: number; left: number }[]; visit: string }) {
  const [open, setOpen] = useState<string | null>(rows[0]?.id ?? null);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("m");
    if (!wanted || !rows.some((r) => r.id === wanted)) return;
    setOpen(wanted);
    // Aimed at again while the page settles, unless the visitor has taken over.
    const aim = () => document.getElementById(`m-${wanted}`)?.scrollIntoView({ block: "start" });
    const timers = [500, 1100, 1900].map((at) => window.setTimeout(aim, at)), stop = () => timers.forEach(clearTimeout);
    const hands = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    hands.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
    return () => { stop(); hands.forEach((e) => window.removeEventListener(e, stop)); };
  }, [rows]);

  const toggle = (id: string) => {
    const next = open === id ? null : id;
    setOpen(next);
    window.history.replaceState(window.history.state, "", next ? `?m=${next}` : window.location.pathname);
  };

  return (
    <div className="story">
      <div className="story-axis hidden lg:block" aria-hidden><div className="relative ms-[38%] h-8">
        {years.map((y) => <span key={y.year} className="mid absolute text-[1.05rem] text-soft" style={{ left: `${y.left}%` }}>{y.year}</span>)}
      </div></div>
      <ol className="border-b border-line">
        {rows.map((r) => {
          const on = open === r.id;
          return (
            <li key={r.id} id={`m-${r.id}`} className="border-t border-line">
              <h3 className="!text-base">
                <button type="button" onClick={() => toggle(r.id)} aria-expanded={on} aria-controls={`p-${r.id}`} className="group grid w-full items-center gap-x-6 gap-y-3 py-5 text-left lg:grid-cols-[38%_1fr] lg:gap-0">
                  <span className="flex items-start justify-between gap-4 lg:pe-8">
                    <span>
                      <span className={`story-name block text-[clamp(1.35rem,2.2vw,1.8rem)] leading-tight transition-colors ${on ? "mid text-accent" : "narrow group-hover:text-accent"}`}><i className="bulb" aria-hidden />{r.company}</span>
                      <span className="mt-1 block font-sans font-normal [font-stretch:normal]">{r.role}</span>
                      <span className="block font-sans text-[.95rem] font-normal text-soft [font-stretch:normal] lg:hidden">{r.period}</span>
                    </span>
                    <ChevronDown size={24} aria-hidden className={`mt-1 flex-none transition-transform duration-300 ${on ? "rotate-180" : ""}`} />
                  </span>
                  <span className="relative block h-3 lg:h-12" aria-hidden>
                    <span className="absolute inset-0 hidden lg:block">{years.map((y) => <i key={y.year} className="absolute inset-y-0 w-px bg-line" style={{ left: `${y.left}%` }} />)}</span>
                    <span className="absolute inset-0 rounded-sm bg-ink/10 lg:hidden" />
                    <m.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                      className={`story-bar absolute inset-y-0 origin-left rounded-sm lg:inset-y-2 ${on ? "bg-accent" : "bg-[#a9508f] group-hover:bg-accent"} ${r.ongoing ? "lg:rounded-r-none" : ""}`} style={{ left: `${r.left}%`, width: `${r.width}%` }} />
                    <span className={`absolute top-1/2 hidden -translate-y-1/2 whitespace-nowrap bg-ground px-1.5 font-sans text-[.95rem] font-semibold [font-stretch:normal] lg:block`}
                      style={r.left + r.width > 55 ? { right: `${100 - r.left + 1.2}%` } : { left: `${r.left + r.width + 1.2}%` }}>{r.duration}</span>
                  </span>
                </button>
              </h3>
              <m.div id={`p-${r.id}`} role="region" aria-label={r.company} initial={false} animate={{ height: on ? "auto" : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }} inert={!on} className="overflow-hidden">
                <div className="mb-8 rounded bg-[linear-gradient(120deg,#55207a,#2c1254_60%)] p-6 sm:p-10">
                  <p className="flex flex-wrap gap-x-8 gap-y-1 text-[#ffd3e0]"><span>{r.kind}</span><span>{r.period} ({r.duration})</span><span>{r.place}</span></p>
                  {r.body}
                  {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="link mt-7 inline-flex items-center gap-1.5 py-2">{visit} {r.company}<ArrowUpRight size={18} aria-hidden /></a>}
                </div>
              </m.div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
