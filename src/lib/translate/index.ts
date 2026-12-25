import "server-only";
import { inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Doc } from "@/db/schema";
import { cleanDoc, type Node } from "@/lib/blog/format";
import { LIMIT } from "@/lib/blog/rules";
import { askEngine, TranslationError, type Line } from "./engine";
import { bare, cut, FIELDS, fromLine, rebuild, toLine, toTranslate, type Fields, type Piece, type Value } from "./pieces";

const { translationMemory: memory } = schema;
const limitOf = (kind: string) => (kind === "caption" || kind === "alt" ? 300 : (LIMIT as Record<string, unknown>)[kind] as number | undefined);
const short = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);

async function remember(hashes: string[]): Promise<Map<string, Value>> {
  const found = new Map<string, Value>();
  for (let i = 0; i < hashes.length; i += 500) for (const r of await db().select({ hash: memory.hash, target: memory.target }).from(memory).where(inArray(memory.hash, hashes.slice(i, i + 500)))) found.set(r.hash, r.target as Value);
  return found;
}
/** A machine never writes over a correction made by hand. */
async function learn(rows: { hash: string; target: Value; byHand: boolean }[]) {
  const unique = [...new Map(rows.map((r) => [r.hash, r])).values()];
  for (let i = 0; i < unique.length; i += 200) await db().insert(memory).values(unique.slice(i, i + 200)).onConflictDoUpdate({
    target: memory.hash, set: { target: sql`excluded.target`, byHand: sql`excluded.by_hand`, usedAt: sql`now()` }, setWhere: sql`excluded.by_hand or not ${memory.byHand}`,
  });
}

/** True when nothing has to be asked: the English version is ready at once. */
export async function isKnown(pieces: Piece[]) {
  const wanted = pieces.filter(toTranslate).map((p) => p.hash);
  return (await remember([...new Set(wanted)])).size === new Set(wanted).size;
}

/** Translates what the memory does not know, in parcels, and keeps each parcel at once: a failure halfway loses nothing. */
async function complete(pieces: Piece[], context: string) {
  const wanted = [...new Map(pieces.filter(toTranslate).map((p) => [p.hash, p])).values()];
  const known = await remember(wanted.map((p) => p.hash));
  let left = wanted.filter((p) => !known.has(p.hash));
  for (let round = 0; left.length && round < 3; round++) {
    const refused: Piece[] = [];
    for (const parcel of parcels(left)) {
      // On the last round the styles of a stubborn paragraph are given up, not its words.
      const lines: Line[] = parcel.map((p, id) => ({ id, role: p.kind, text: toLine(round === 2 && typeof p.value !== "string" ? bare(p.value) : p.value), limit: limitOf(p.kind) }));
      const got = await askEngine(lines, context), rows: { hash: string; target: Value; byHand: boolean }[] = [];
      parcel.forEach((p, id) => {
        const line = got.get(id), max = limitOf(p.kind);
        const value = line === undefined ? null : fromLine(line, round === 2 && typeof p.value !== "string" ? bare(p.value) : p.value);
        if (!value) { refused.push(p); return; }
        const target = typeof value === "string" && max ? short(value, max) : value;
        known.set(p.hash, target); rows.push({ hash: p.hash, target, byHand: false });
      });
      if (rows.length) await learn(rows);
    }
    left = refused;
  }
  if (left.length) throw new TranslationError("Une partie du texte n'a pas pu être traduite.");
  return known;
}
function* parcels(list: Piece[]) {
  let some: Piece[] = [], size = 0;
  for (const p of list) {
    const n = toLine(p.value).length;
    if (some.length && (some.length >= 60 || size + n > 9000)) { yield some; some = []; size = 0; }
    some.push(p); size += n;
  }
  if (some.length) yield some;
}

export async function translate(fields: Fields, doc: Doc): Promise<{ fields: Fields; content: Doc; source: string[] }> {
  const pieces = cut(fields, doc), known = await complete(pieces, short([fields.title, fields.description].filter(Boolean).join(". "), 400));
  const made = rebuild(fields, doc, known), content = cleanDoc(made.doc);
  if (!content) throw new TranslationError("La traduction obtenue n'a pas la forme attendue.");
  return { fields: made.fields, content, source: pieces.map((p) => p.hash) };
}

/** Short names: categories, tags, descriptions of images. */
export async function translateWords(texts: string[], kind: string): Promise<string[]> {
  const pieces = texts.map((t) => cut({ title: "", subtitle: "", description: "", seoTitle: "", seoDescription: "" }, { type: "doc", content: [{ type: "image", attrs: { caption: t } }] })[FIELDS.length]!);
  const known = await complete(pieces.map((p) => ({ ...p, kind })), `short ${kind} of a blog`);
  return texts.map((t, i) => { const v = known.get(pieces[i]!.hash); return typeof v === "string" ? v : t; });
}

/**
 * Edem corrected the English by hand. Each corrected piece is remembered for its French original, so the next translations
 * use his words. False when pieces were added or removed: nothing tells any more which one goes with which.
 */
export async function learnFromHand(source: string[], fields: Fields, doc: Doc): Promise<boolean> {
  const pieces = cut(fields, doc);
  if (pieces.length !== source.length) return false;
  const known = await remember([...new Set(source)]);
  const same = (a: Value | undefined, b: Value) => a !== undefined && JSON.stringify(shape(a)) === JSON.stringify(shape(b));
  await learn(pieces.flatMap((p, i) => (toTranslate(p) && !same(known.get(source[i]!), p.value) && known.has(source[i]!) ? [{ hash: source[i]!, target: p.value, byHand: true }] : [])));
  return true;
}
const shape = (v: Value) => (typeof v === "string" ? v : merge(v).map((n) => [n.type, n.text ?? "", (n.marks ?? []).map((m) => [m.type, Object.entries(m.attrs ?? {}).sort()])]));
/** The editor joins neighbours that carry the same style. */
const merge = (v: Node[]) => v.reduce<Node[]>((out, n) => { const last = out.at(-1); if (last && n.type === "text" && last.type === "text" && JSON.stringify(last.marks ?? []) === JSON.stringify(n.marks ?? [])) out[out.length - 1] = { ...last, text: (last.text ?? "") + (n.text ?? "") }; else out.push(n); return out; }, []);
