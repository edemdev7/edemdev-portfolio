import type { Doc } from "@/db/schema";

/**
 * What an article may contain. The editor, the server, the preview and the public page all read this file.
 * Fonts, sizes and colours are kept as names, never as values: a new design restyles every article already written.
 */
export const FONTS = { titre: "Titre", etroit: "Étroite", serif: "Classique", mono: "Machine" } as const;
export const SIZES = { petit: "Petit", grand: "Grand", geant: "Très grand" } as const;
export const COLORS = { rose: "Rose", orange: "Orange", jaune: "Jaune", turquoise: "Turquoise", bleu: "Bleu", violet: "Violet", gris: "Gris" } as const;
export const MARKERS = { rose: "Rose", orange: "Orange", jaune: "Jaune", turquoise: "Turquoise", violet: "Violet" } as const;
export const WIDTHS = { petite: "Petite", moyenne: "Moyenne", pleine: "Pleine largeur" } as const;
export const ALIGNS = { left: "À gauche", center: "Au centre", right: "À droite" } as const;
export const LANGUAGES = {
  bash: "Bash", c: "C", cpp: "C++", csharp: "C#", css: "CSS", dart: "Dart", diff: "Diff", dockerfile: "Dockerfile", go: "Go", graphql: "GraphQL", xml: "HTML", ini: "INI, TOML",
  java: "Java", javascript: "JavaScript", json: "JSON", kotlin: "Kotlin", markdown: "Markdown", nginx: "Nginx", php: "PHP", powershell: "PowerShell", python: "Python", rust: "Rust", scss: "SCSS",
  sql: "SQL", swift: "Swift", typescript: "TypeScript", yaml: "YAML", plaintext: "Texte brut",
} as const;
export type Language = keyof typeof LANGUAGES;

export type Mark = { type: string; attrs?: Record<string, unknown> };
export type Node = { type: string; attrs?: Record<string, unknown>; content?: Node[]; text?: string; marks?: Mark[] };

/* ---------- Links and videos ---------- */

/** Web pages, emails and pages of this site. Anything else, javascript: first, is not a link. */
export function safeHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > 2000 || /[\u0000-\u001f\s]/.test(s)) return null;
  if (/^(\/(?!\/)|#)/.test(s)) return s.includes("\\") ? null : s;
  try { const u = new URL(s); return ["http:", "https:", "mailto:", "tel:"].includes(u.protocol) ? s : null; } catch { return null; }
}
/** « exemple.com » and « moi@exemple.com », as people type them. */
export const linkFrom = (typed: string) => {
  const s = typed.trim();
  return safeHref(s) ?? (/^[^\s@/]+@[^\s@/]+\.[a-z]{2,}$/i.test(s) ? safeHref(`mailto:${s}`) : /^[\w-]+(\.[\w-]+)+([/?#:]\S*)?$/.test(s) ? safeHref(`https://${s}`) : null);
};

export const VIDEOS = {
  youtube: { name: "YouTube", id: /^[\w-]{11}$/, src: (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`, page: (id: string) => `https://www.youtube.com/watch?v=${id}` },
  vimeo: { name: "Vimeo", id: /^\d{5,12}$/, src: (id: string) => `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`, page: (id: string) => `https://vimeo.com/${id}` },
  dailymotion: { name: "Dailymotion", id: /^x[a-z0-9]{4,10}$/, src: (id: string) => `https://geo.dailymotion.com/player.html?video=${id}`, page: (id: string) => `https://www.dailymotion.com/video/${id}` },
} as const;
export type Provider = keyof typeof VIDEOS;
export const isVideo = (p: unknown, id: unknown): p is Provider => typeof p === "string" && Object.hasOwn(VIDEOS, p) && typeof id === "string" && VIDEOS[p as Provider].id.test(id);

/** Reads the address of a video page. Only the service and the number are kept, never the pasted address. */
export function videoFrom(typed: string): { provider: Provider; video: string } | null {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(typed.trim()) ? typed.trim() : `https://${typed.trim()}`); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music|player|geo)\./, ""), path = u.pathname.split("/").filter(Boolean);
  let provider: Provider | null = null, video: string | undefined;
  if (host === "youtu.be") [provider, video] = ["youtube", path[0]];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") [provider, video] = ["youtube", path[0] === "watch" ? u.searchParams.get("v") ?? undefined : ["shorts", "embed", "live"].includes(path[0] ?? "") ? path[1] : undefined];
  else if (host === "vimeo.com") [provider, video] = ["vimeo", path.find((p) => /^\d+$/.test(p))];
  else if (host === "dai.ly") [provider, video] = ["dailymotion", path[0]];
  else if (host === "dailymotion.com") [provider, video] = ["dailymotion", u.searchParams.get("video") ?? (path[0] === "video" ? path[1] : undefined)];
  return provider && isVideo(provider, video) ? { provider, video: video! } : null;
}

/* ---------- The document ---------- */

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const BLOCK = ["paragraph", "heading", "blockquote", "bulletList", "orderedList", "codeBlock", "horizontalRule", "image", "video", "table"];
const INLINE = ["text", "hardBreak"];
/** Which block goes inside which. */
const INSIDE: Record<string, string[]> = {
  doc: BLOCK, paragraph: INLINE, heading: INLINE, blockquote: BLOCK, bulletList: ["listItem"], orderedList: ["listItem"], listItem: BLOCK, codeBlock: ["text"],
  table: ["tableRow"], tableRow: ["tableHeader", "tableCell"], tableHeader: BLOCK, tableCell: BLOCK, hardBreak: [], horizontalRule: [], image: [], video: [],
};
/** Blocks that make no sense empty. */
const FULL = new Set(["blockquote", "bulletList", "orderedList", "listItem", "table", "tableRow", "tableHeader", "tableCell"]);

type Attrs = Record<string, unknown>;
const oneOf = (list: object, v: unknown) => (typeof v === "string" && Object.hasOwn(list, v) ? v : undefined);
const count = (v: unknown, from: number, to: number) => (Number.isInteger(v) && (v as number) >= from && (v as number) <= to ? v : undefined);
const words = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.replace(/\s+/g, " ").trim().slice(0, max) : undefined);
const align = (v: unknown) => (v === "center" || v === "right" ? v : undefined);

/** The only attributes that exist. `null` refuses the whole node. */
const ATTRS: Record<string, (a: Attrs) => Attrs | null> = {
  paragraph: (a) => ({ textAlign: align(a.textAlign) }),
  heading: (a) => (count(a.level, 1, 4) ? { level: a.level, textAlign: align(a.textAlign) } : null),
  orderedList: (a) => ({ start: count(a.start, 2, 9999) }),
  codeBlock: (a) => ({ language: oneOf(LANGUAGES, a.language) ?? "plaintext" }),
  image: (a) => (typeof a.media === "string" && UUID.test(a.media) ? { media: a.media, alt: words(a.alt, 300), caption: words(a.caption, 300), width: oneOf(WIDTHS, a.width) ?? "pleine", align: oneOf(ALIGNS, a.align) ?? "center" } : null),
  video: (a) => (isVideo(a.provider, a.video) ? { provider: a.provider, video: a.video, caption: words(a.caption, 300) } : null),
  tableHeader: (a) => ({ colspan: count(a.colspan, 2, 30), rowspan: count(a.rowspan, 2, 200) }),
  tableCell: (a) => ({ colspan: count(a.colspan, 2, 30), rowspan: count(a.rowspan, 2, 200) }),
};
const MARKS: Record<string, (a: Attrs) => Attrs | null> = {
  bold: () => ({}), italic: () => ({}), underline: () => ({}), strike: () => ({}), code: () => ({}), superscript: () => ({}), subscript: () => ({}),
  link: (a) => { const href = safeHref(a.href); return href ? { href } : null; },
  textStyle: (a) => { const t = { font: oneOf(FONTS, a.font), size: oneOf(SIZES, a.size), color: oneOf(COLORS, a.color) }; return t.font || t.size || t.color ? t : null; },
  highlight: (a) => ({ tone: oneOf(MARKERS, a.tone) ?? "jaune" }),
};
const compact = (a: Attrs) => { const left = Object.entries(a).filter(([, v]) => v !== undefined); return left.length ? { attrs: Object.fromEntries(left) } : {}; };

/**
 * Rebuilds a document piece by piece from the lists above. Unknown attributes and unsafe links disappear, an image still
 * being sent is left out, and an unknown block refuses everything (null). Nothing is copied without being recognised.
 */
export function cleanDoc(raw: unknown): Doc | null {
  let total = 0;
  const REFUSED = Symbol();
  const visit = (raw: unknown, parent: string, depth: number): Node | null => {
    if (typeof raw !== "object" || raw === null || depth > 40 || ++total > 60_000) throw REFUSED;
    const n = raw as Record<string, unknown>, type = n.type;
    if (typeof type !== "string" || !INSIDE[parent]!.includes(type)) throw REFUSED;
    if (type === "text") {
      if (typeof n.text !== "string") throw REFUSED;
      if (!n.text) return null;
      const seen = new Set<string>();
      const marks = parent === "codeBlock" || !Array.isArray(n.marks) ? [] : n.marks.flatMap((m: Mark) => {
        if (typeof m !== "object" || m === null || typeof m.type !== "string" || !Object.hasOwn(MARKS, m.type)) throw REFUSED;
        const a = MARKS[m.type]!(m.attrs ?? {});
        return a && !seen.has(m.type) && seen.add(m.type) ? [{ type: m.type, ...compact(a) }] : [];
      });
      return { type, text: n.text, ...(marks.length ? { marks } : {}) };
    }
    const attrs = ATTRS[type]?.(typeof n.attrs === "object" && n.attrs ? n.attrs as Attrs : {}) ?? (ATTRS[type] ? null : {});
    if (!attrs) return null;
    if (n.content !== undefined && !Array.isArray(n.content)) throw REFUSED;
    const content = ((n.content as unknown[]) ?? []).flatMap((c) => visit(c, type, depth + 1) ?? []);
    // An image taken out can leave its quote or its cell empty.
    if (!content.length && (type === "tableHeader" || type === "tableCell" || type === "listItem")) content.push({ type: "paragraph" });
    if (type === "listItem" && content[0]?.type !== "paragraph") content.unshift({ type: "paragraph" });
    if (!content.length && FULL.has(type)) return null;
    return { type, ...compact(attrs), ...(content.length ? { content } : {}) };
  };
  try {
    const d = raw as { type?: unknown; content?: unknown };
    if (typeof d !== "object" || d === null || d.type !== "doc" || (d.content !== undefined && !Array.isArray(d.content))) return null;
    const content = ((d.content as unknown[]) ?? []).flatMap((c) => visit(c, "doc", 0) ?? []);
    while (content.length && content.at(-1)!.type === "paragraph" && !content.at(-1)!.content) content.pop(); // the empty line kept under the text
    return { type: "doc", content };
  } catch (e) { if (e === REFUSED) return null; throw e; }
}

export function eachNode(doc: Doc, see: (n: Node) => void) {
  const walk = (n: Node) => { see(n); n.content?.forEach(walk); };
  walk(doc as Node);
}
export function mediaIn(...docs: Doc[]) {
  const ids = new Set<string>();
  for (const d of docs) eachNode(d, (n) => { if (n.type === "image" && typeof n.attrs?.media === "string") ids.add(n.attrs.media); });
  return [...ids];
}
/** Same content, whatever the order in which the database returns the keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a), l = Object.keys(b);
  return k.length === l.length && k.every((x) => Object.hasOwn(b, x) && same((a as Attrs)[x], (b as Attrs)[x]));
}
