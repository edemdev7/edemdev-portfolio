import type { Doc } from "@/db/schema";

/** Pure helpers, shared by the editor and the server. */

type Node = { type?: string; text?: string; content?: Node[] };
const BLOCKS = new Set(["paragraph", "heading", "blockquote", "listItem", "codeBlock", "tableCell", "tableHeader", "caption", "hardBreak"]);

/** The words of a document, one line per block. */
export function docText(doc: Doc): string {
  let out = "";
  const walk = (n: Node) => {
    if (typeof n.text === "string") out += n.text;
    n.content?.forEach(walk);
    if (n.type && BLOCKS.has(n.type)) out += "\n";
  };
  walk(doc as Node);
  return out.replace(/\n{2,}/g, "\n").trim();
}
export const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’\-.][\p{L}\p{N}]+)*/gu)?.length ?? 0;
/** 200 words a minute: an ordinary pace on a screen. */
export const readingTime = (words: number) => Math.max(1, Math.round(words / 200));

export const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase()
  .replace(/['’]/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "");

/** Plain writing to document and back, until the full editor of the next step. A blank line starts a paragraph. */
export const docFromPlain = (text: string): Doc => ({ type: "doc", content: text.replace(/\r/g, "").split(/\n{2,}/).map((p) => p.replace(/^\n+|\n+$/g, "")).filter((p) => p.trim()).map((p) => ({
  type: "paragraph", content: p.split("\n").flatMap((line, i) => [...(i ? [{ type: "hardBreak" }] : []), ...(line ? [{ type: "text", text: line }] : [])]),
})) });
export const docToPlain = (doc: Doc) => ((doc.content ?? []) as Node[]).map((p) => (p.content ?? []).map((n) => (n.type === "hardBreak" ? "\n" : n.text ?? "")).join("")).join("\n\n");
