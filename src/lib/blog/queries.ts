import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { mediaIn } from "./format";
import { mediaUrl } from "@/lib/media/storage";

const { article, articleLive, articleTag, articleTranslation, category, event, media, tag } = schema;
export type State = "draft" | "published" | "scheduled" | "archived";
export const PAGE = 20;

export type MediaItem = { id: string; url: string; thumb: string; width: number; height: number; bytes: number; alt: string; name: string; createdAt: string; sizes: { width: number; url: string }[] };
export const asMedia = (m: typeof media.$inferSelect): MediaItem => ({
  id: m.id, url: mediaUrl(m.key), thumb: mediaUrl(m.sizes.find((s) => s.width >= 480)?.key ?? m.key), width: m.width, height: m.height,
  bytes: m.bytes + m.sizes.reduce((n, s) => n + s.bytes, 0), alt: m.alt, name: m.originalName, createdAt: m.createdAt.toISOString(),
  sizes: [...m.sizes, m].map((s) => ({ width: s.width, url: mediaUrl(s.key) })).sort((a, b) => a.width - b.width),
});
export const mediaOf = async (ids: string[]) => (ids.length ? (await db().select().from(media).where(inArray(media.id, ids))).map(asMedia) : []);

const stateOf = (status: string, at: Date | null): State => (status === "published" && at && at > new Date() ? "scheduled" : status as State);
const like = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

export async function listArticles(f: { q?: string; state?: string; category?: string; page?: number; limit?: number }) {
  const where: (SQL | undefined)[] = [];
  if (f.q) where.push(sql`exists (select 1 from ${articleTranslation} t where t.article_id = ${article.id} and (unaccent(t.title) ilike unaccent(${like(f.q)}) or unaccent(t.description) ilike unaccent(${like(f.q)}) or t.slug ilike ${like(f.q)}))`);
  if (f.state === "draft" || f.state === "archived") where.push(eq(article.status, f.state));
  if (f.state === "published") where.push(eq(article.status, "published"), sql`${article.publishedAt} <= now()`);
  if (f.state === "scheduled") where.push(eq(article.status, "published"), sql`${article.publishedAt} > now()`);
  if (f.category && /^[0-9a-f-]{36}$/.test(f.category)) where.push(eq(article.categoryId, f.category));
  const filter = and(...where), limit = f.limit ?? PAGE;
  const [total] = await db().select({ n: count() }).from(article).where(filter);
  const pages = Math.max(1, Math.ceil((total?.n ?? 0) / limit)), page = Math.min(Math.max(1, f.page ?? 1), pages);
  const rows = await db().query.article.findMany({
    where: filter, orderBy: [desc(article.updatedAt), desc(article.id)], limit, offset: (page - 1) * limit,
    with: { category: true, cover: true, translations: { columns: { locale: true, title: true, slug: true, words: true, readingTime: true } }, live: { columns: { locale: true, updatedAt: true } } },
  });
  const views = rows.length ? await db().select({ id: event.articleId, n: count() }).from(event).where(and(eq(event.type, "view"), inArray(event.articleId, rows.map((r) => r.id)))).groupBy(event.articleId) : [];
  return { total: total?.n ?? 0, page, pages, rows: rows.map((r) => {
    const main = r.translations.find((t) => t.locale === "fr") ?? r.translations[0];
    return {
      id: r.id, title: main?.title || "Sans titre", words: main?.words ?? 0, locales: r.translations.map((t) => t.locale).sort().reverse(),
      state: stateOf(r.status, r.publishedAt), category: r.category?.nameFr ?? null, cover: r.cover ? asMedia(r.cover) : null,
      updatedAt: r.updatedAt.toISOString(), publishedAt: r.publishedAt?.toISOString() ?? null,
      changed: r.live.some((l) => r.updatedAt > l.updatedAt), views: views.find((v) => v.id === r.id)?.n ?? 0,
    };
  }) };
}
export type ArticleRow = Awaited<ReturnType<typeof listArticles>>["rows"][number];

export async function countArticles() {
  const rows = await db().select({ state: sql<State>`case when ${article.status} = 'published' and ${article.publishedAt} > now() then 'scheduled' else ${article.status}::text end`, n: count() }).from(article).groupBy(sql`1`);
  const n = (s: State) => rows.find((r) => r.state === s)?.n ?? 0;
  return { all: rows.reduce((t, r) => t + r.n, 0), draft: n("draft"), published: n("published"), scheduled: n("scheduled"), archived: n("archived") };
}

/** A translation cut short, by a deployment for example, would otherwise look endless. */
export const englishState = (a: { translation: "pending" | "failed" | null; translationNote: string | null; translationAt: Date | null }): { state: "pending" | "failed" | null; note: string | null } =>
  (a.translation === "pending" && Date.now() - (a.translationAt?.getTime() ?? 0) > 6 * 60_000 ? { state: "failed", note: "La traduction a été interrompue." } : { state: a.translation, note: a.translationNote });

export async function getArticle(id: string) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null;
  const a = await db().query.article.findFirst({ where: eq(article.id, id), with: { cover: true, translations: true, tags: true, live: { columns: { locale: true, slug: true, updatedAt: true } } } });
  if (!a) return null;
  return {
    id: a.id, version: a.version, state: stateOf(a.status, a.publishedAt), publishedAt: a.publishedAt?.toISOString() ?? null, updatedAt: a.updatedAt.toISOString(),
    categoryId: a.categoryId, cover: a.cover ? asMedia(a.cover) : null, tagIds: a.tags.map((t) => t.tagId),
    changed: a.live.some((l) => a.updatedAt > l.updatedAt), live: a.live.map((l) => ({ locale: l.locale, slug: l.slug })),
    media: await mediaOf(mediaIn(...a.translations.map((t) => t.content))),
    english: englishState(a),
    translations: a.translations.map(({ locale, slug, title, subtitle, description, seoTitle, seoDescription, content, auto }) => ({ locale, slug, title, subtitle, description, seoTitle, seoDescription, content, auto })),
  };
}
export type ArticleFull = NonNullable<Awaited<ReturnType<typeof getArticle>>>;

export const listCategories = () => db().select({ id: category.id, slug: category.slug, nameFr: category.nameFr, nameEn: category.nameEn, n: sql<number>`(select count(*)::int from ${article} a where a.category_id = "category"."id")` }).from(category).orderBy(asc(category.position), asc(category.nameFr));
export const listTags = () => db().select({ id: tag.id, slug: tag.slug, nameFr: tag.nameFr, nameEn: tag.nameEn, n: sql<number>`(select count(*)::int from ${articleTag} x where x.tag_id = "tag"."id")` }).from(tag).orderBy(asc(tag.nameFr));
export type CategoryItem = Awaited<ReturnType<typeof listCategories>>[number];
export type TagItem = Awaited<ReturnType<typeof listTags>>[number];

export async function listMedia({ q = "", page = 1, limit = 24 }: { q?: string; page?: number; limit?: number }) {
  const filter = q ? or(ilike(media.alt, like(q)), ilike(media.originalName, like(q))) : undefined;
  const [total] = await db().select({ n: count() }).from(media).where(filter);
  const pages = Math.max(1, Math.ceil((total?.n ?? 0) / limit)), at = Math.min(Math.max(1, page), pages);
  const rows = await db().select().from(media).where(filter).orderBy(desc(media.createdAt), desc(media.id)).limit(limit).offset((at - 1) * limit);
  return { total: total?.n ?? 0, page: at, pages, rows: rows.map(asMedia) };
}
/** Titles of the articles that show an image: as a cover, or in the text, draft or online. */
export async function mediaUse(id: string) {
  const rows = await db().execute<{ title: string }>(sql`
    select distinct coalesce(nullif(t.title, ''), 'Sans titre') as title from ${article} a join ${articleTranslation} t on t.article_id = a.id
    where a.cover_id = ${id} or t.content::text like ${`%${id}%`}
      or exists (select 1 from ${articleLive} l where l.article_id = a.id and (l.cover_id = ${id} or l.content::text like ${`%${id}%`}))`);
  return rows.rows.map((r) => r.title);
}
export async function countViews() { const [r] = await db().select({ n: count() }).from(event).where(eq(event.type, "view")); return r?.n ?? 0; }
