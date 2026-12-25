import "server-only";
import { and, eq, isNull, ne, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { translate, translateWords } from "@/lib/translate";
import { canTranslate, TranslationError } from "@/lib/translate/engine";
import { refreshBlog } from "./cache";
import { isDraftSlug, isTaken, measure, putLive, type Tx } from "./live";
import { slugify } from "./text";

const { article, articleLive, articleTranslation, category, media, tag } = schema;

/** Follows the title until the address is typed by hand or put online, like the French one. */
async function englishSlug(tx: Tx, id: string, title: string): Promise<string> {
  const [[draft], [live]] = await Promise.all([
    tx.select({ slug: articleTranslation.slug, title: articleTranslation.title }).from(articleTranslation).where(and(eq(articleTranslation.articleId, id), eq(articleTranslation.locale, "en"))),
    tx.select({ slug: articleLive.slug }).from(articleLive).where(and(eq(articleLive.articleId, id), eq(articleLive.locale, "en"))),
  ]);
  if (draft && !isDraftSlug(draft.slug) && (live || draft.slug.replace(/-\d+$/, "") !== slugify(draft.title).replace(/-\d+$/, ""))) return draft.slug;
  const base = slugify(title) || `article-${id.slice(0, 8)}`;
  for (let n = 1; ; n++) { const slug = n === 1 ? base : `${base.slice(0, 84)}-${n}`; if (!(await isTaken(tx, id, "en", slug))) return slug; }
}

/**
 * Writes the English version from the French one. `turn` is the moment it was asked for: when a newer request exists, or
 * when Edem took the English over by hand meanwhile, this one leaves without writing anything.
 */
export async function makeEnglish(id: string, turn: Date, live: boolean): Promise<"done" | "failed" | "old"> {
  const mine = and(eq(article.id, id), eq(article.translationAt, turn));
  try {
    const from = live
      ? await db().query.articleLive.findFirst({ where: and(eq(articleLive.articleId, id), eq(articleLive.locale, "fr")) })
      : await db().query.articleTranslation.findFirst({ where: and(eq(articleTranslation.articleId, id), eq(articleTranslation.locale, "fr")) });
    if (!from) { await db().update(article).set({ translation: null }).where(mine); return "old"; }
    const { title, subtitle, description, seoTitle, seoDescription } = from;
    const made = await translate({ title, subtitle, description, seoTitle, seoDescription }, from.content);
    const done = await db().transaction(async (tx) => {
      const [a] = await tx.select().from(article).where(mine).for("update");
      if (!a) return false;
      const [now] = await tx.select({ auto: articleTranslation.auto }).from(articleTranslation).where(and(eq(articleTranslation.articleId, id), eq(articleTranslation.locale, "en")));
      await tx.update(article).set({ translation: null, translationNote: null }).where(eq(article.id, id));
      if (now && !now.auto) return false;
      const written = { ...made.fields, content: made.content, slug: await englishSlug(tx, id, made.fields.title || title) };
      const row = { ...written, ...measure(made.content), auto: true, source: made.source, updatedAt: new Date() };
      await tx.insert(articleTranslation).values({ articleId: id, locale: "en", ...row }).onConflictDoUpdate({ target: [articleTranslation.articleId, articleTranslation.locale], set: row });
      if (live) {
        const [fr] = await tx.select().from(articleLive).where(and(eq(articleLive.articleId, id), eq(articleLive.locale, "fr")));
        if (fr) await putLive(tx, id, "en", written, { categoryId: fr.categoryId, coverId: fr.coverId, tagIds: fr.tagIds, publishedAt: fr.publishedAt, updatedAt: fr.updatedAt });
      }
      return true;
    });
    return done ? "done" : "old";
  } catch (error) {
    if (!(error instanceof TranslationError)) console.error("English version", id, error);
    const note = error instanceof TranslationError ? error.message : "La traduction a échoué.";
    await db().update(article).set({ translation: "failed", translationNote: note }).where(mine).catch(() => {});
    return "failed";
  }
}

/** Categories, tags and descriptions of images: whatever has no English name yet. Until then the French one is shown. */
export async function nameInEnglish() {
  if (!canTranslate()) return;
  try {
    const [cats, tags, pics] = await Promise.all([
      db().select({ id: category.id, fr: category.nameFr }).from(category).where(eq(category.nameEn, "")).limit(60),
      db().select({ id: tag.id, fr: tag.nameFr }).from(tag).where(or(isNull(tag.nameEn), eq(tag.nameEn, ""))).limit(60),
      db().select({ id: media.id, fr: media.alt }).from(media).where(and(ne(media.alt, ""), eq(media.altEn, ""))).limit(60),
    ]);
    // Each write checks that the French has not changed in the meantime.
    if (cats.length) for (const [i, en] of (await translateWords(cats.map((c) => c.fr), "category name")).entries()) await db().update(category).set({ nameEn: en.slice(0, 60) }).where(and(eq(category.id, cats[i]!.id), eq(category.nameFr, cats[i]!.fr), eq(category.nameEn, "")));
    if (tags.length) for (const [i, en] of (await translateWords(tags.map((t) => t.fr), "tag")).entries()) await db().update(tag).set({ nameEn: en.slice(0, 60) }).where(and(eq(tag.id, tags[i]!.id), eq(tag.nameFr, tags[i]!.fr)));
    if (pics.length) for (const [i, en] of (await translateWords(pics.map((m) => m.fr), "image description")).entries()) await db().update(media).set({ altEn: en }).where(and(eq(media.id, pics[i]!.id), eq(media.alt, pics[i]!.fr)));
    if (cats.length + tags.length + pics.length) refreshBlog();
  } catch (error) { console.warn("English names", String(error)); }
}
