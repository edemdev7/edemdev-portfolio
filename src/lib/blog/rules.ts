import { z } from "zod";
import type { Doc } from "@/db/schema";
import { cleanDoc } from "./format";
import { isEmptyDoc } from "./text";

/** What the server accepts. The editor uses the same limits for its counters. */
export const LIMIT = { title: 140, subtitle: 200, description: 320, seoTitle: 70, seoDescription: 170, slug: 90, tags: 8, content: 1_500_000 } as const;

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const line = (max: number) => z.string().max(max).transform((s) => s.replace(/[\r\n\t]+/g, " ").trim());
export const localeSchema = z.enum(["fr", "en"]);
export const id = z.uuid();
export const slugSchema = z.string().min(1).max(LIMIT.slug).regex(SLUG);

/** Kept as cleanDoc() rebuilt it, never as it was sent. */
const content = z.unknown().transform((raw, ctx): Doc => {
  const doc = cleanDoc(raw);
  if (doc && JSON.stringify(doc).length <= LIMIT.content) return doc;
  ctx.addIssue({ code: "custom", message: doc ? "too long" : "unknown" });
  return z.NEVER;
});

export const translationSchema = z.object({
  locale: localeSchema, slug: slugSchema, title: line(LIMIT.title), subtitle: line(LIMIT.subtitle), description: line(LIMIT.description),
  seoTitle: line(LIMIT.seoTitle), seoDescription: line(LIMIT.seoDescription), content,
});
export const draftSchema = z.object({
  id, version: z.int().positive(), categoryId: id.nullable(), coverId: id.nullable(),
  tagIds: z.array(id).max(LIMIT.tags), translations: z.array(translationSchema).max(2),
  /** Edem chose to replace a version written elsewhere: that one goes to the history first. */
  replacing: z.boolean().optional(),
});
export type DraftInput = z.input<typeof draftSchema>;
export type TranslationInput = z.input<typeof translationSchema>;

/** Why an article cannot go online yet. Empty when it can. */
export function missing(a: { categoryId: string | null; coverId: string | null }, t: { title: string; description: string; content: Doc }) {
  const list: { field: string; text: string }[] = [];
  if (!t.title.trim()) list.push({ field: "title", text: "un titre" });
  if (!t.description.trim()) list.push({ field: "description", text: "une description courte" });
  if (isEmptyDoc(t.content)) list.push({ field: "content", text: "un contenu" });
  if (!a.coverId) list.push({ field: "cover", text: "une image de couverture" });
  if (!a.categoryId) list.push({ field: "category", text: "une catégorie" });
  return list;
}

export type Fail = { ok: false; code: "auth" | "invalid" | "conflict" | "missing" | "gone" | "failed"; message: string; fields?: Record<string, string>; version?: number };
export type Result<T = object> = ({ ok: true } & T) | Fail;
