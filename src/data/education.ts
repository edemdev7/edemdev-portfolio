import { l, type L10n } from "@/lib/text";
import type { SkillId } from "./skills";

export type Education = { id: string; title: L10n; school: string; start: string; end: string; place: L10n; status: L10n; skills: SkillId[] };

export const education: Education[] = [
  {
    id: "epitech", title: l("Certification développeur fullstack", "Full-stack developer certification"), school: "Coding Academy by Epitech",
    start: "2024-06", end: "2025-03", place: l("Cotonou, Bénin", "Cotonou, Benin"),
    status: l("Obtenue, mention Assez bien", "Awarded with honours (Assez bien)"),
    skills: ["javascript", "typescript", "react", "nextjs", "nodejs", "mysql", "mongodb", "postgresql"],
  },
  {
    id: "esgis", title: l("Licence en architecture logicielle", "Bachelor's degree in software architecture"), school: "ESGIS Bénin",
    start: "2021-10", end: "2024-06", place: l("Cotonou, Bénin", "Cotonou, Benin"),
    status: l("Diplôme obtenu", "Degree awarded"), skills: [],
  },
  {
    id: "bac", title: l("Baccalauréat série D", "Baccalauréat, science track (série D)"), school: "CEG Sèmè-Podji",
    start: "2020-09", end: "2021-07", place: l("Sèmè-Podji, Bénin", "Sèmè-Podji, Benin"),
    status: l("Obtenu, mention Assez bien", "Awarded with honours (Assez bien)"), skills: [],
  },
];
