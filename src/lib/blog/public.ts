import "server-only";
import { and, count, desc, eq, inArray, lte, ne, sql, type SQL } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db, hasDb, schema } from "@/db";
import type { BodyMedia } from "@/components/blog/ArticleBody";
import type { Locale } from "@/i18n/config";
import { BLOG } from "./cache";
import { mediaIn } from "./format";
import { asMedia } from "./queries";
import { searchQuery } from "./search";

/**
 * What visitors may read: `article_live` only, once its hour has come. Drafts are in other tables, so no mistake here can
 * show one.
 */
const { articleLive: live, category, event, media, slugRedirect, tag } = schema;
const isOut = (locale: Locale) => and(eq(live.locale, locale), lte(live.publishedAt, sql`now()`));
export const PAGE_SIZE = 9;

export type Term = { slug: string; name: string };
export type Card = { slug: string; title: string; description: string; category: Term | null; cover: BodyMedia | null; date: string; minutes: number; views: number };
export type Results = { cards: Card[]; total: number; page: number; pages: number };
export type Filter = { q?: string; category?: string; tag?: string; page?: number };

const termName = (t: { nameFr: string; nameEn: string | null }, locale: Locale) => (locale === "en" && t.nameEn) || t.nameFr;
const picture = (m: typeof media.$inferSelect, locale: Locale): BodyMedia => { const { id, url, width, height, sizes } = asMedia(m); return { id, url, width, height, sizes, alt: (locale === "en" && m.altEn) || m.alt }; };

/** During a build, a sleeping or missing database must not stop the site from being published. */
const building = process.env.NEXT_PHASE === "phase-production-build";
async function orEmpty<T>(empty: T, work: () => Promise<T>): Promise<T> {
  if (!hasDb()) return empty;
  try { return await work(); } catch (error) { if (building) { console.warn("Blog: base injoignable pendant le build"); return empty; } throw error; }
}
/** Kept a few minutes, and thrown away as soon as the studio publishes. The delay is what makes scheduled articles appear. */
const stored = <A extends unknown[], T>(name: string, work: (...a: A) => Promise<T>) => unstable_cache(work, [name], { tags: [BLOG], revalidate: 120 });

async function cardsOf(rows: { articleId: string; slug: string; title: string; description: string; readingTime: number; publishedAt: Date; categoryId: string | null; coverId: string | null }[], locale: Locale): Promise<Card[]> {
  if (!rows.length) return [];
  const cats = [...new Set(rows.flatMap((r) => r.categoryId ?? []))], pics = [...new Set(rows.flatMap((r) => r.coverId ?? []))];
  const [c, m, v] = await Promise.all([
    cats.length ? db().select().from(category).where(inArray(category.id, cats)) : [],
    pics.length ? db().select().from(media).where(inArray(media.id, pics)) : [],
    db().select({ id: event.articleId, n: count() }).from(event).where(and(eq(event.type, "view"), inArray(event.articleId, rows.map((r) => r.articleId)))).groupBy(event.articleId),
  ]);
  return rows.map((r) => {
    const cat = c.find((x) => x.id === r.categoryId), pic = m.find((x) => x.id === r.coverId);
    return { slug: r.slug, title: r.title, description: r.description, category: cat ? { slug: cat.slug, name: termName(cat, locale) } : null, cover: pic ? picture(pic, locale) : null, date: r.publishedAt.toISOString(), minutes: r.readingTime, views: v.find((x) => x.id === r.articleId)?.n ?? 0 };
  });
}
const columns = { articleId: live.articleId, slug: live.slug, title: live.title, description: live.description, readingTime: live.readingTime, publishedAt: live.publishedAt, categoryId: live.categoryId, coverId: live.coverId };

const query = async (locale: Locale, f: Filter): Promise<Results> => orEmpty({ cards: [], total: 0, page: 1, pages: 1 }, async () => {
  const where: (SQL | undefined)[] = [isOut(locale)], q = f.q?.trim(), rank = q && /[\p{L}\p{N}]/u.test(q) ? searchQuery(locale, q) : null;
  if (rank) where.push(sql`${live.search} @@ ${rank}`); else if (q) where.push(sql`false`);
  if (f.category) where.push(sql`${live.categoryId} in (select c.id from ${category} c where c.slug = ${f.category})`);
  if (f.tag) where.push(sql`exists (select 1 from ${tag} t where t.slug = ${f.tag} and t.id = any(${live.tagIds}))`);
  const filter = and(...where), [n] = await db().select({ n: count() }).from(live).where(filter);
  const total = n?.n ?? 0, pages = Math.max(1, Math.ceil(total / PAGE_SIZE)), page = Math.min(Math.max(1, Math.trunc(f.page ?? 1)), pages);
  const rows = await db().select(columns).from(live).where(filter).orderBy(...(rank ? [sql`ts_rank(${live.search}, ${rank}) desc`] : []), desc(live.publishedAt), desc(live.articleId)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  return { cards: await cardsOf(rows, locale), total, page, pages };
});
const pageOf = stored("list", (locale: Locale, page: number) => query(locale, { page }));
/** Whatever visitors type is never stored: only the plain list is. */
export const findArticles = (locale: Locale, f: Filter) => (f.q || f.category || f.tag ? query(locale, f) : pageOf(locale, f.page ?? 1));

/** Only the categories and tags that lead somewhere. */
export const listTerms = stored("terms", async (locale: Locale): Promise<{ categories: Term[]; tags: Term[] }> => orEmpty({ categories: [], tags: [] }, async () => {
  const [cats, tags] = await Promise.all([
    db().select().from(category).where(sql`exists (select 1 from ${live} l where l.category_id = "category"."id" and l.locale = ${locale} and l.published_at <= now())`).orderBy(category.position, category.nameFr),
    db().select({ slug: tag.slug, nameFr: tag.nameFr, nameEn: tag.nameEn, n: sql<number>`(select count(*)::int from ${live} l where "tag"."id" = any(l.tag_ids) and l.locale = ${locale} and l.published_at <= now())`.as("n") }).from(tag).orderBy(desc(sql`n`), tag.nameFr).limit(24),
  ]);
  return { categories: cats.map((c) => ({ slug: c.slug, name: termName(c, locale) })), tags: tags.filter((t) => t.n > 0).map((t) => ({ slug: t.slug, name: termName(t, locale) })) };
}));

const load = stored("article", async (locale: Locale, slug: string) => orEmpty(null, async () => {
  const [a] = await db().select().from(live).where(and(isOut(locale), eq(live.slug, slug)));
  if (!a) return null;
  const at = a.publishedAt.toISOString();
  const beside = (older: boolean) => db().select(columns).from(live).where(and(isOut(locale), ne(live.articleId, a.articleId), older ? sql`${live.publishedAt} <= ${at}` : sql`${live.publishedAt} > ${at}`)).orderBy(older ? desc(live.publishedAt) : live.publishedAt).limit(1);
  const [self, pictures, tags, other, near, older, newer] = await Promise.all([
    cardsOf([a], locale),
    mediaIn(a.content).length ? db().select().from(media).where(inArray(media.id, mediaIn(a.content))) : [],
    a.tagIds.length ? db().select().from(tag).where(inArray(tag.id, a.tagIds)) : [],
    db().select({ slug: live.slug }).from(live).where(and(isOut(locale === "fr" ? "en" : "fr"), eq(live.articleId, a.articleId))),
    // Shared tags count most, then the category. Without either, nothing is similar.
    db().select({ ...columns, score: sql<number>`(select count(*)::int from unnest(${live.tagIds}) x where x = any(${sql.param(a.tagIds)}::uuid[])) * 2 + (case when ${live.categoryId} = ${a.categoryId} then 1 else 0 end)`.as("score") }).from(live)
      .where(and(isOut(locale), ne(live.articleId, a.articleId), sql`(${live.tagIds} && ${sql.param(a.tagIds)}::uuid[] or ${live.categoryId} = ${a.categoryId})`)).orderBy(desc(sql`score`), desc(live.publishedAt)).limit(3),
    beside(true), beside(false),
  ]);
  return {
    id: a.articleId, ...self[0]!, subtitle: a.subtitle, content: a.content, seoTitle: a.seoTitle, seoDescription: a.seoDescription, updated: a.updatedAt.toISOString(),
    media: pictures.map((m) => picture(m, locale)), tags: tags.map((t) => ({ slug: t.slug, name: termName(t, locale) })), otherSlug: other[0]?.slug ?? null,
    similar: await cardsOf(near, locale), previous: (await cardsOf(older, locale))[0] ?? null, next: (await cardsOf(newer, locale))[0] ?? null,
  };
}));
export type LiveArticle = NonNullable<Awaited<ReturnType<typeof load>>>;
/** Once per page, for its title and its content. */
export const readArticle = cache((locale: Locale, slug: string) => load(locale, slug));

/** A former address, or the address of the other language: where the article is now. */
export const findMoved = stored("moved", async (locale: Locale, slug: string): Promise<{ slug: string | null; known: boolean }> => orEmpty({ slug: null, known: false }, async () => {
  const other = locale === "fr" ? "en" : "fr";
  const [old, there] = await Promise.all([
    db().select({ id: slugRedirect.articleId }).from(slugRedirect).where(and(eq(slugRedirect.slug, slug), sql`${slugRedirect.locale} in (${locale}, ${other})`)).limit(1),
    db().select({ id: live.articleId }).from(live).where(and(isOut(other), eq(live.slug, slug))).limit(1),
  ]);
  const id = there[0]?.id ?? old[0]?.id;
  if (!id) return { slug: null, known: false };
  const [now] = await db().select({ slug: live.slug }).from(live).where(and(isOut(locale), eq(live.articleId, id)));
  return { slug: now?.slug ?? null, known: true };
}));
