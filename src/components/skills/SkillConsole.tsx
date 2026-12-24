"use client";
import { m } from "framer-motion";
import { useRef, useState, type KeyboardEvent } from "react";
import { TLink } from "@/components/motion/TLink";
import type { Category, Level } from "@/data/skills";
import { TURN, type Turn } from "@/lib/turn";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import type { Skill } from "@/lib/skills";
import { skillIcons } from "./icons";

type Props = { locale: Locale; skills: Skill[]; categories: { id: Category; name: string }[]; years: { year: number; left: number }[] };

/** Filled, half, ring, dashed: the level reads without colour. */
function Mark({ level }: { level: Level }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="flex-none">
      <circle cx="9" cy="9" r="7" fill={level === "core" ? "#ffcf4d" : "none"} stroke={level === "core" ? "#ffcf4d" : level === "practiced" ? "#6fe3da" : level === "interest" ? "#ff8fb8" : "#ffcf8f"} strokeWidth="2" strokeDasharray={level === "unconfirmed" ? "3 3" : undefined} />
      {level === "practiced" && <path d="M9 2a7 7 0 0 1 0 14z" fill="#6fe3da" />}
    </svg>
  );
}
const order: Record<Level, number> = { core: 0, practiced: 1, interest: 2, unconfirmed: 3 };

export function SkillConsole({ locale, skills, categories, years }: Props) {
  const d = ui(locale).skills;
  const [cat, setCat] = useState<Category>(categories[0]!.id);
  const sorted = (c: Category) => skills.filter((s) => s.category === c).sort((a, b) => order[a.level] - order[b.level]);
  const [picked, setPicked] = useState<Partial<Record<Category, string>>>({});
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const name = (s: Skill) => (typeof s.name === "string" ? s.name : s.name[locale]);
  const levels = (Object.keys(order) as Level[]).filter((lv) => skills.some((s) => s.level === lv));

  /** The camera of the page turns towards another part of town (see Parallax.tsx). */
  const show = (i: number) => {
    setCat(categories[i]!.id);
    window.dispatchEvent(new CustomEvent<Turn>(TURN, { detail: { at: i / (categories.length - 1), light: i } }));
  };

  const arrows = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = (categories.findIndex((c) => c.id === cat) + step + categories.length) % categories.length;
    show(i); tabs.current[i]?.focus();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
      <div role="tablist" aria-label={d.categories} aria-orientation="vertical" onKeyDown={arrows} className="-mx-[clamp(1.15rem,4vw,3.5rem)] flex gap-2 overflow-x-auto px-[clamp(1.15rem,4vw,3.5rem)] pb-2 lg:mx-0 lg:block lg:overflow-visible lg:p-0">
        {categories.map((c, i) => {
          const on = c.id === cat;
          return (
            <button key={c.id} ref={(el) => { tabs.current[i] = el; }} role="tab" id={`tab-${c.id}`} aria-selected={on} aria-controls={`panel-${c.id}`} tabIndex={on ? 0 : -1} onClick={() => show(i)}
              className={`relative flex min-h-12 flex-none items-center rounded px-4 text-left lg:w-full lg:rounded-none lg:border-t lg:border-line lg:px-0 lg:py-3 ${on ? "bg-accent text-night lg:bg-transparent lg:text-ink" : "bg-ink/10 text-soft hover:text-ink lg:bg-transparent"}`}>
              {on && <m.span layoutId="skill-mark" className="absolute -left-4 top-1/2 hidden size-2.5 -translate-y-1/2 rounded-full bg-accent lg:block" />}
              <span className={`${on ? "mid" : "narrow"} whitespace-nowrap text-[1.15rem] lg:whitespace-normal lg:text-[1.4rem]`}>{c.name}</span>
            </button>
          );
        })}
      </div>

      <div>
        {categories.map((c) => {
          const list = sorted(c.id);
          const selected = list.find((s) => s.id === picked[c.id]) ?? list[0]!;
          return (
            <div key={c.id} role="tabpanel" id={`panel-${c.id}`} aria-labelledby={`tab-${c.id}`} hidden={cat !== c.id}>
              <div className="grid gap-8 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:gap-12">
                <ul>
                  {list.map((s, i) => {
                    const Icon = skillIcons[s.icon] ?? skillIcons.code!;
                    const on = selected.id === s.id;
                    return (
                      <m.li key={s.id} initial={{ opacity: 0, x: 24 }} animate={cat === c.id ? { opacity: 1, x: 0 } : { opacity: 0, x: 24 }} transition={{ duration: 0.35, delay: cat === c.id ? i * 0.035 : 0 }}>
                        <button type="button" onClick={() => setPicked((p) => ({ ...p, [c.id]: s.id }))} onFocus={() => setPicked((p) => ({ ...p, [c.id]: s.id }))} aria-pressed={on}
                          className={`grid w-full grid-cols-[2.6rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded border-b border-line px-3 py-3 text-left sm:grid-cols-[2.6rem_minmax(0,1fr)_minmax(0,38%)] ${on ? "bg-ink/12" : "hover:bg-ink/6"}`}>
                          <Icon size={24} aria-hidden className={on ? "text-accent" : "text-soft"} />
                          <span className="grid gap-0.5">
                            <span className="text-lg font-semibold">{name(s)}</span>
                            <span className="flex items-center gap-2 text-[.95rem] text-soft"><Mark level={s.level} />{d.levels[s.level]}</span>
                          </span>
                          <span className="strip col-start-2 sm:col-start-auto" aria-hidden>{s.usage.map((u) => <i key={u.id} className={u.kind} style={{ left: `${u.left}%`, width: `${u.width}%`, "--i": i } as React.CSSProperties} />)}</span>
                        </button>
                        {on && <div className="px-3 py-4 xl:hidden"><Detail s={s} locale={locale} name={name(s)} /></div>}
                      </m.li>
                    );
                  })}
                  <li aria-hidden className="mt-2 hidden grid-cols-[2.6rem_minmax(0,1fr)_minmax(0,38%)] gap-x-3 px-3 text-[.9rem] text-soft sm:grid">
                    <span /><span /><span className="relative h-6">{years.map((y) => <span key={y.year} className="absolute" style={{ left: `${y.left}%` }}>{y.year}</span>)}</span>
                  </li>
                </ul>
                <div className="hidden xl:block"><div className="sticky top-28 rounded bg-[linear-gradient(150deg,#2447c9,#131b5c_75%)] p-8"><Detail s={selected} locale={locale} name={name(selected)} /></div></div>
              </div>
            </div>
          );
        })}
        <div className="mt-12 max-w-3xl">
          <h2 className="!text-xl">{d.legend}</h2>
          <dl className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
            {levels.map((lv) => <div key={lv}><dt className="flex items-center gap-2.5 font-semibold"><Mark level={lv} />{d.levels[lv]}</dt><dd className="ps-7 text-soft">{d.levelHelp[lv]}</dd></div>)}
          </dl>
          <p className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-soft"><span className="flex items-center gap-2"><span className="strip w-9"><i className="work inset-x-0" /></span>{d.work}</span><span className="flex items-center gap-2"><span className="strip w-9"><i className="study inset-x-0" /></span>{d.study}</span></p>
        </div>
      </div>
    </div>
  );
}

function Detail({ s, name, locale }: { s: Skill; name: string; locale: Locale }) {
  const d = ui(locale).skills;
  const Icon = skillIcons[s.icon] ?? skillIcons.code!;
  return (
    <div>
      <Icon size={44} strokeWidth={1.6} aria-hidden className="hidden xl:block" />
      <p className="mid mt-5 hidden text-3xl xl:block">{name}</p>
      <p className="xl:mt-3 xl:text-lg">{s.text[locale]}</p>
      <p className="mt-5 font-semibold xl:mt-7">{d.usage}</p>
      {s.usage.length === 0 ? <p className="mt-1 text-[#dfe6ff]">{d.noUsage}</p> : (
        <ul className="mt-1">
          {s.usage.map((u) => (
            <li key={u.id} className="border-b border-line py-2.5 last:border-0">
              {u.experience ? <TLink href={`/${locale}/experience?m=${u.experience}`} className="link inline-block py-0.5">{u.label}</TLink> : <span>{u.label}</span>}
              <span className="block text-[.95rem] text-[#dfe6ff]">{u.detail[locale]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
