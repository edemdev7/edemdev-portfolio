import { createHash } from "node:crypto";
import type { Doc } from "@/db/schema";
import type { Node } from "@/lib/blog/format";

/**
 * Cuts an article into pieces to translate: its fields, each paragraph or title, each caption. Code blocks, videos, images
 * and the structure stay out of it: a translation can never change them.
 */
export type Fields = { title: string; subtitle: string; description: string; seoTitle: string; seoDescription: string };
export const FIELDS = ["title", "subtitle", "description", "seoTitle", "seoDescription"] as const;
export type Value = string | Node[];
export type Piece = { hash: string; kind: string; value: Value };

const digest = (kind: string, value: Value) => createHash("sha256").update(typeof value === "string" ? `fr>en/1/${(FIELDS as readonly string[]).includes(kind) ? kind : "note"}/${value}` : `fr>en/1/nodes/${JSON.stringify(value.map(plainOrder))}`).digest("hex");
/** jsonb gives keys back in its own order: the fingerprint must not depend on it. */
const plainOrder = (n: Node): unknown => [n.type, n.text ?? "", (n.marks ?? []).map((m) => [m.type, Object.entries(m.attrs ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))])];

const piece = (kind: string, value: Value): Piece => ({ hash: digest(kind, value), kind, value });
const hasWords = (v: Value) => /\p{L}/u.test(typeof v === "string" ? v : v.map((n) => n.text ?? "").join(""));

/** Calls `see` with each translatable place of a document; what it returns, if anything, replaces it. */
function places(doc: Doc, see: (kind: string, v: Value) => Value | undefined): Doc {
  const visit = (n: Node): Node => {
    if ((n.type === "paragraph" || n.type === "heading") && n.content) { const next = see(n.type, n.content); return next === undefined ? n : { ...n, content: next as Node[] }; }
    if (n.type === "image" || n.type === "video") {
      const attrs = { ...n.attrs };
      for (const k of ["caption", "alt"]) if (typeof attrs[k] === "string" && attrs[k]) { const next = see(k, attrs[k] as string); if (next !== undefined) attrs[k] = next; }
      return { ...n, attrs };
    }
    return n.type !== "codeBlock" && n.content ? { ...n, content: n.content.map(visit) } : n;
  };
  return { type: "doc", content: ((doc.content ?? []) as Node[]).map(visit) };
}

export function cut(fields: Fields, doc: Doc): Piece[] {
  const list = FIELDS.map((k) => piece(k, fields[k]));
  places(doc, (kind, v) => { list.push(piece(kind, v)); return undefined; });
  return list;
}
/** What really has to be translated: neither empty, nor only figures or emojis. */
export const toTranslate = (p: Piece) => hasWords(p.value);

export function rebuild(fields: Fields, doc: Doc, known: Map<string, Value>): { fields: Fields; doc: Doc } {
  const get = (kind: string, v: Value) => known.get(digest(kind, v));
  return {
    fields: Object.fromEntries(FIELDS.map((k) => { const t = get(k, fields[k]); return [k, typeof t === "string" ? t : fields[k]]; })) as Fields,
    doc: places(doc, (kind, v) => { const t = get(kind, v); return t !== undefined && typeof t === typeof v ? t : undefined; }),
  };
}

/* ---------- A paragraph as one line of text ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
const isCode = (n: Node) => !!n.marks?.some((m) => m.type === "code");

/** Styled words are wrapped in <g1>…</g1>; inline code and line breaks become <x1/>, which nothing can translate. */
export function toLine(v: Value): string {
  if (typeof v === "string") return esc(v);
  return v.map((n, i) => (n.type === "hardBreak" || isCode(n) ? `<x${i}/>` : n.marks?.length ? `<g${i}>${esc(n.text ?? "")}</g${i}>` : esc(n.text ?? ""))).join("");
}
/** Null when a tag was lost, invented or crossed: the paragraph is then asked for again. */
export function fromLine(line: string, v: Value): Value | null {
  if (typeof v === "string") { const t = unesc(line.replace(/<\/?[gx]\d+\s*\/?>/g, "")).replace(/\s+/g, " ").trim(); return t || null; }
  const out: Node[] = [], seen = new Set<number>();
  let open: number | null = null;
  const add = (t: string) => { if (!t) return; const marks = open === null ? undefined : v[open]!.marks; out.push({ type: "text", text: unesc(t), ...(marks ? { marks } : {}) }); };
  for (const part of line.split(/(<\/?[gx]\d+\s*\/?>)/)) {
    const tag = /^<(\/?)([gx])(\d+)\s*(\/?)>$/.exec(part);
    if (!tag) { add(part); continue; }
    const i = Number(tag[3]), n = v[i];
    if (!n) return null;
    if (tag[2] === "x") { if (tag[1]) continue; if (seen.has(i) || !(n.type === "hardBreak" || isCode(n))) return null; seen.add(i); out.push(n); }
    else if (tag[1]) { if (open !== i) return null; open = null; }
    else { if (open !== null || seen.has(i) || !n.marks?.length) return null; seen.add(i); open = i; }
  }
  const wanted = v.flatMap((n, i) => (n.type === "hardBreak" || n.marks?.length ? [i] : []));
  return open === null && wanted.every((i) => seen.has(i)) && out.some((n) => n.text?.trim()) ? out : null;
}
/** Last resort: the sentence without its styles rather than no sentence at all. Code and line breaks are kept as text. */
export const bare = (v: Node[]): Node[] => [{ type: "text", text: v.map((n) => (n.type === "hardBreak" ? " " : n.text ?? "")).join("") }];
