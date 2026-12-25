import { l, type L10n } from "@/lib/text";

export type SectionId = "home" | "about" | "experience" | "skills" | "projects" | "blog" | "resume" | "contact";

/**
 * The site is one night in Cotonou: each page has its own hour, and its sky follows.
 * `sky` runs from the zenith to the horizon.
 */
export type Section = {
  id: SectionId;
  path: string;
  game: string;
  plain: L10n;
  hour: string;
  sky: [string, string, string, string, string];
  sea: [string, string];
  ground: string;
  accent: string;
  light: { kind: "sun" | "moon"; x: number; y: number; size: number };
};

export const sections: Section[] = [
  {
    id: "home", path: "", game: "Edemdev", plain: l("Accueil", "Home"), hour: "18:52",
    sky: ["#24104f", "#6b1f7c", "#d93a7c", "#ff7a45", "#ffc071"], sea: ["#e8557c", "#3a1262"], ground: "#160a30", accent: "#ff8a3d",
    light: { kind: "sun", x: 72.5, y: 37, size: 56 },
  },
  {
    id: "about", path: "/about", game: "Character", plain: l("À propos", "About"), hour: "19:20",
    sky: ["#1b1048", "#4f1d7c", "#a82a7e", "#f2566b", "#ff9f63"], sea: ["#c43c7c", "#2c1054"], ground: "#180a33", accent: "#ff8a3d",
    light: { kind: "sun", x: 70, y: 56, size: 36 },
  },
  {
    id: "experience", path: "/experience", game: "Story mode", plain: l("Parcours", "Experience"), hour: "20:45",
    sky: ["#0d0a2e", "#241357", "#55207a", "#93307e", "#e2577c"], sea: ["#1f0f45", "#12062b"], ground: "#12062b", accent: "#ff5d94",
    light: { kind: "sun", x: 50, y: 66, size: 22 },
  },
  {
    id: "skills", path: "/skills", game: "Skills", plain: l("Compétences", "Skills"), hour: "22:30",
    sky: ["#060720", "#0b1140", "#122070", "#1b3fae", "#2f6fe0"], sea: ["#14308c", "#0a0f36"], ground: "#0a0d30", accent: "#6c9bff",
    light: { kind: "moon", x: 49, y: 30, size: 13 },
  },
  {
    id: "projects", path: "/projects", game: "Missions", plain: l("Projets", "Projects"), hour: "00:00",
    sky: ["#0a0524", "#200b4a", "#46146f", "#8a1f80", "#e0397f"], sea: ["#8a1f7a", "#180838"], ground: "#14072e", accent: "#ff4f94",
    light: { kind: "moon", x: 74, y: 28, size: 11 },
  },
  {
    id: "blog", path: "/blog", game: "Radio", plain: l("Blog", "Blog"), hour: "02:30",
    sky: ["#05031c", "#110a3a", "#25135f", "#4a2191", "#7a3fc4"], sea: ["#321876", "#0a0626"], ground: "#0f0828", accent: "#b98cff",
    light: { kind: "moon", x: 24, y: 24, size: 9 },
  },
  {
    id: "resume", path: "/resume", game: "Save game", plain: l("CV", "Resume"), hour: "05:40",
    sky: ["#0a1238", "#143064", "#1d6286", "#38a5a0", "#a9dcc0"], sea: ["#2b8a92", "#0a2340"], ground: "#071a30", accent: "#3fdccd",
    light: { kind: "moon", x: 78, y: 22, size: 8 },
  },
  {
    id: "contact", path: "/contact", game: "Contact mission", plain: l("Contact", "Contact"), hour: "06:50",
    sky: ["#1c2a6b", "#5b4a9e", "#d8688f", "#ff9b6a", "#ffe0a0"], sea: ["#e07f86", "#3a2a72"], ground: "#1a1244", accent: "#ffb45e",
    light: { kind: "sun", x: 72, y: 60, size: 30 },
  },
];

export const section = (id: SectionId) => sections.find((s) => s.id === id)!;
export const menu = sections.filter((s) => s.id !== "home");
/** Section of a pathname such as /fr/projects/paykko. */
export const sectionOf = (pathname: string): Section => {
  const rest = "/" + (pathname.split("/")[2] ?? "");
  return menu.find((s) => s.path === rest) ?? sections[0]!;
};
export const skyGradient = (s: Section) =>
  `linear-gradient(180deg, ${s.sky[0]} 0%, ${s.sky[1]} 34%, ${s.sky[2]} 62%, ${s.sky[3]} 84%, ${s.sky[4]} 100%)`;
