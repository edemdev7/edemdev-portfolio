import { education } from "@/data/education";
import { experiences } from "@/data/experiences";
import { skillDefs, type Level, type SkillDef } from "@/data/skills";
import { monthIndex, nowMonth } from "./dates";
import type { L10n } from "./text";

export type Usage = { id: string; label: string; detail: L10n; kind: "work" | "study"; left: number; width: number; experience?: string };
export type Skill = Omit<SkillDef, "level"> & { level: Level; usage: Usage[] };

/** The strip on the Skills page and the chart on Story mode share this axis. */
export const axis = () => {
  const from = Math.min(...experiences.map((e) => monthIndex(e.start)));
  const to = monthIndex(nowMonth()) + 1;
  const years: { year: number; left: number }[] = [];
  for (let y = Math.ceil(from / 12); y * 12 < to; y++) years.push({ year: y, left: ((y * 12 - from) / (to - from)) * 100 });
  const place = (start: string, end: string | null) => {
    const a = Math.max(from, monthIndex(start)), b = Math.min(to, end ? monthIndex(end) + 1 : to);
    return { left: ((a - from) / (to - from)) * 100, width: ((b - a) / (to - from)) * 100 };
  };
  return { years, place };
};

export function getSkills(): Skill[] {
  const { place } = axis();
  return skillDefs.map((def) => {
    const work = experiences.filter((e) => e.skills.includes(def.id));
    const study = education.filter((e) => e.skills.includes(def.id));
    const usage: Usage[] = [
      ...work.map((e) => ({ id: e.id, label: e.company, detail: e.role, kind: "work" as const, experience: e.id, ...place(e.start, e.end) })),
      ...study.map((e) => ({ id: e.id, label: e.school, detail: e.title, kind: "study" as const, ...place(e.start, e.end) })),
    ];
    const level: Level = def.level ?? (work.length >= 2 ? "core" : usage.length ? "practiced" : "unconfirmed");
    return { ...def, level, usage };
  });
}
