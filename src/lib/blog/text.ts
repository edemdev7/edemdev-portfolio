import type { Doc } from "@/db/schema";
import { eachNode, type Node } from "./format";

/** Pure helpers, shared by the editor and the server. */

const BLOCKS = new Set(["paragraph", "heading", "codeBlock", "tableRow", "image", "video"]);
const CELLS = new Set(["tableCell", "tableHeader"]);

/** The words of a document, one line per block, captions included. */
export function docText(doc: Doc): string {
  let out = "";
  const walk = (n: Node) => {
    if (n.text) out += n.text;
    if (n.type === "hardBreak" || CELLS.has(n.type)) out += " ";
    if ((n.type === "image" || n.type === "video") && typeof n.attrs?.caption === "string") out += n.attrs.caption;
    n.content?.forEach(walk);
    if (BLOCKS.has(n.type)) out += "\n";
  };
  walk(doc as Node);
  return out.replace(/[ \t]*\n\s*/g, "\n").trim();
}
/** Letters, spaces and punctuation, without line breaks. */
export const countCharacters = (text: string) => [...text.replace(/\n/g, "")].length;
export const isEmptyDoc = (doc: Doc) => { let found = false; eachNode(doc, (n) => { if (n.text?.trim() || n.type === "image" || n.type === "video") found = true; }); return !found; };
export const countWords = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’\-.][\p{L}\p{N}]+)*/gu)?.length ?? 0;
/** 200 words a minute: an ordinary pace on a screen. */
export const readingTime = (words: number) => Math.max(1, Math.round(words / 200));

export const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase()
  .replace(/['’]/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "");
