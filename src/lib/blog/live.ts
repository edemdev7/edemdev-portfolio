import "server-only";
import { and, desc, eq, max, ne, notInArray, sql } from "drizzle-orm";
import { schema, type db } from "@/db";
import type { Doc } from "@/db/schema";
import { searchVector } from "./search";
import { countWords, docText, readingTime } from "./text";

/** What publishing by hand and the automatic English version have in common. */
const { articleLive, articleTranslation, revision, slugRedirect } = schema;
export type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
export type Locale = "fr" | "en";
export type Written = { slug: string; title: string; subtitle: string; description: string; seoTitle: string; seoDescription: string; content: Doc };
export type Frame = { categoryId: string | null; coverId: string | null; tagIds: string[]; publishedAt: Date; updatedAt: Date };

export const measure = (content: Doc) => { const words = countWords(docText(content)); return { words, readingTime: readingTime(words) }; };

/** Puts one language online. A changed address keeps working; an address used again stops redirecting. */
export async function putLive(tx: Tx, articleId: string, locale: Locale, t: Written, frame: Frame) {
  const { slug, title, subtitle, description, seoTitle, seoDescription, content } = t;
  const [old] = await tx.select({ slug: articleLive.slug }).from(articleLive).where(and(eq(articleLive.articleId, articleId), eq(articleLive.locale, locale)));
  const values = {
    slug, title, subtitle, description, seoTitle, seoDescription, content, ...measure(content), ...frame,
    search: sql`${searchVector(locale, title, "A")} || ${searchVector(locale, `${subtitle} ${description}`, "B")} || ${searchVector(locale, docText(content), "C")}`,
  };
  await tx.insert(articleLive).values({ articleId, locale, ...values }).onConflictDoUpdate({ target: [articleLive.articleId, articleLive.locale], set: values });
  await tx.delete(slugRedirect).where(and(eq(slugRedirect.locale, locale), eq(slugRedirect.slug, slug)));
  if (old && old.slug !== slug) await tx.insert(slugRedirect).values({ locale, slug: old.slug, articleId }).onConflictDoUpdate({ target: [slugRedirect.locale, slugRedirect.slug], set: { articleId } });
  await keep(tx, articleId, locale, "publish", { slug, title, subtitle, description, seoTitle, seoDescription, content, categoryId: frame.categoryId, coverId: frame.coverId });
}

/** History: one automatic point every ten minutes at most, the last forty are kept. Publications always are. */
export async function keep(tx: Tx, articleId: string, locale: Locale, reason: "auto" | "publish", snapshot: object) {
  const same = and(eq(revision.articleId, articleId), eq(revision.locale, locale));
  if (reason === "auto") {
    const [last] = await tx.select({ at: max(revision.createdAt) }).from(revision).where(same);
    if (last?.at && Date.now() - last.at.getTime() < 10 * 60_000) return;
  }
  await tx.insert(revision).values({ articleId, locale, reason, snapshot });
  const recent = tx.select({ id: revision.id }).from(revision).where(and(same, eq(revision.reason, "auto"))).orderBy(desc(revision.createdAt)).limit(40);
  await tx.delete(revision).where(and(same, eq(revision.reason, "auto"), notInArray(revision.id, recent)));
}

/** Another article already uses this address, in the studio or online. */
export async function isTaken(tx: Tx, articleId: string, locale: Locale, slug: string) {
  const rows = await tx.select({ id: articleTranslation.articleId }).from(articleTranslation).where(and(eq(articleTranslation.locale, locale), eq(articleTranslation.slug, slug), ne(articleTranslation.articleId, articleId)))
    .union(tx.select({ id: articleLive.articleId }).from(articleLive).where(and(eq(articleLive.locale, locale), eq(articleLive.slug, slug), ne(articleLive.articleId, articleId))));
  return rows.length > 0;
}
export const isDraftSlug = (slug: string) => /^brouillon-[0-9a-f]{8}$/.test(slug);
