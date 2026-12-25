"use server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Doc } from "@/db/schema";
import { getAdmin } from "@/lib/admin";
import { discard } from "@/lib/media/storage";
import { isKnown, learnFromHand } from "@/lib/translate";
import { canTranslate } from "@/lib/translate/engine";
import { cut } from "@/lib/translate/pieces";
import { refreshBlog } from "./cache";
import { makeEnglish, nameInEnglish } from "./english";
import { cleanDoc, mediaIn } from "./format";
import { isDraftSlug, isTaken, keep, measure, putLive } from "./live";
import { englishState, mediaOf, mediaUse, type MediaItem } from "./queries";
import { draftSchema, id as uuid, LIMIT, localeSchema, missing, slugSchema, type Fail, type Result, type TranslationInput } from "./rules";
import { slugify } from "./text";

const { article, articleLive, articleTag, articleTranslation, category, media, revision, tag } = schema;
const fail = (code: Fail["code"], message: string, more: Partial<Fail> = {}): Fail => ({ ok: false, code, message, ...more });
const GONE = fail("gone", "Cet article n'existe plus.");
const LANGUAGE = { fr: "française", en: "anglaise" } as const;

/** Every action goes through here: who is asking, then what they send, then the work. Nothing trusts the page. */
async function run<S extends z.ZodType, T extends object>(schemaOf: S, raw: unknown, work: (input: z.output<S>) => Promise<Result<T>>): Promise<Result<T>> {
  const admin = await getAdmin();
  if (!admin?.user.twoFactorEnabled) return fail("auth", "Votre session a expiré.");
  const parsed = schemaOf.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!, field = String(issue.path.findLast((p) => typeof p === "string") ?? "");
    return fail("invalid", field === "slug" ? "L'adresse ne peut contenir que des lettres sans accent, des chiffres et des tirets." : field === "content" ? issue.message === "too long" ? "L'article est trop long pour être enregistré. Coupez-le en deux." : "Le contenu comporte un élément inconnu." : "Une information est trop longue ou invalide.", { fields: field ? { [field]: issue.message } : undefined });
  }
  try { return await work(parsed.data); } catch (error) {
    const pg = (error as { cause?: { code?: string; constraint?: string } }).cause;
    if (pg?.code === "23505") return fail("invalid", /tag|category/.test(pg.constraint ?? "") ? "Ce nom existe déjà." : "Cette adresse est déjà prise par un autre article.", { fields: { slug: "taken" } });
    if (pg?.code === "23503") return fail("invalid", "Une catégorie, un tag ou une image choisie n'existe plus. Rechargez la page.");
    console.error("Studio action", error);
    return fail("failed", "L'enregistrement a échoué. Réessayez dans un instant.");
  }
}

/* ---------- Writing ---------- */

export async function createArticle(): Promise<Result<{ id: string }>> {
  return run(z.undefined(), undefined, async () => {
    const created = await db().transaction(async (tx) => {
      const [row] = await tx.insert(article).values({}).returning({ id: article.id });
      await tx.insert(articleTranslation).values({ articleId: row!.id, locale: "fr", slug: `brouillon-${row!.id.slice(0, 8)}` });
      return row!;
    });
    return { ok: true, id: created.id };
  });
}

/** Saves the draft. What visitors read does not move: see publishArticle. */
export async function saveDraft(raw: unknown): Promise<Result<{ version: number; savedAt: string; english: "auto" | "hand" | null }>> {
  return run(draftSchema, raw, async (d) => {
   // An automatic English text corrected by hand: the correction is learned, and the text goes on following the French.
   const en = d.translations.find((t) => t.locale === "en");
   const [was] = en ? await db().select({ auto: articleTranslation.auto, source: articleTranslation.source }).from(articleTranslation).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, "en"))) : [];
   const auto = !!(en && was?.auto && (await learnFromHand(was.source, en, en.content)));
   return db().transaction(async (tx): Promise<Result<{ version: number; savedAt: string; english: "auto" | "hand" | null }>> => {
    for (const t of d.translations) {
      if (await isTaken(tx, d.id, t.locale, t.slug)) return fail("invalid", "Cette adresse est déjà prise par un autre article.", { fields: { slug: t.locale } });
    }
    const now = new Date();
    if (d.replacing) {
      const [a] = await tx.select().from(article).where(eq(article.id, d.id));
      const old = await tx.select().from(articleTranslation).where(eq(articleTranslation.articleId, d.id));
      if (a) for (const { articleId, locale, words: _w, readingTime: _r, updatedAt: _u, auto: _a, source: _s, ...t } of old) await tx.insert(revision).values({ articleId, locale, reason: "replaced", snapshot: { ...t, categoryId: a.categoryId, coverId: a.coverId } });
    }
    const [row] = await tx.update(article).set({ categoryId: d.categoryId, coverId: d.coverId, updatedAt: now, version: sql`${article.version} + 1` })
      .where(and(eq(article.id, d.id), eq(article.version, d.version))).returning({ version: article.version });
    if (!row) {
      const [there] = await tx.select({ version: article.version }).from(article).where(eq(article.id, d.id));
      return there ? fail("conflict", "Cet article a été modifié ailleurs, dans un autre onglet ou sur un autre appareil.", { version: there.version }) : GONE;
    }
    for (const { locale, ...t } of d.translations) {
      const values = { ...t, ...measure(t.content), updatedAt: now, ...(locale === "en" ? { auto } : {}) };
      const done = await tx.update(articleTranslation).set(values).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, locale))).returning({ l: articleTranslation.locale });
      if (!done.length) continue; // the language was removed in another tab
      await keep(tx, d.id, locale, "auto", { ...t, categoryId: d.categoryId, coverId: d.coverId });
    }
    await tx.delete(articleTag).where(eq(articleTag.articleId, d.id));
    if (d.tagIds.length) await tx.insert(articleTag).values([...new Set(d.tagIds)].map((tagId) => ({ articleId: d.id, tagId })));
    return { ok: true, version: row.version, savedAt: now.toISOString(), english: en ? (auto ? "auto" : "hand") : null };
   });
  });
}

/** Lets a page left open, or shown again by the back button, know that it is out of date. */
export async function articleVersion(raw: unknown): Promise<Result<{ version: number }>> {
  return run(uuid, raw, async (which) => {
    const [a] = await db().select({ version: article.version }).from(article).where(eq(article.id, which));
    return a ? { ok: true, version: a.version } : GONE;
  });
}

/* ---------- History ---------- */

export type RevisionItem = { id: string; reason: string; at: string; title: string };
export async function listRevisions(raw: unknown): Promise<Result<{ revisions: RevisionItem[] }>> {
  return run(z.object({ id: uuid, locale: localeSchema }), raw, async (d) => {
    const rows = await db().select({ id: revision.id, reason: revision.reason, at: revision.createdAt, title: sql<string>`coalesce(${revision.snapshot}->>'title', '')` }).from(revision)
      .where(and(eq(revision.articleId, d.id), eq(revision.locale, d.locale))).orderBy(desc(revision.createdAt)).limit(100);
    return { ok: true, revisions: rows.map((r) => ({ ...r, at: r.at.toISOString() })) };
  });
}
type Snapshot = Omit<TranslationInput, "locale" | "content"> & { content: Doc };
export type RevisionFull = Pick<Snapshot, "title" | "subtitle" | "description" | "seoTitle" | "seoDescription" | "content"> & { media: MediaItem[] };
export async function readRevision(raw: unknown): Promise<Result<{ revision: RevisionFull }>> {
  return run(uuid, raw, async (which) => {
    const [r] = await db().select().from(revision).where(eq(revision.id, which));
    if (!r) return fail("gone", "Cette version n'existe plus.");
    const { title, subtitle, description, seoTitle, seoDescription, content } = r.snapshot as Snapshot;
    const doc = cleanDoc(content) ?? { type: "doc" as const, content: [] };
    return { ok: true, revision: { title, subtitle, description, seoTitle, seoDescription, content: doc, media: await mediaOf(mediaIn(doc)) } };
  });
}

/* ---------- Online ---------- */

/** Without a translation service, or without a French text, the English is written by hand as before. */
const followsFrench = (texts: { locale: string; auto: boolean }[]) => canTranslate() && texts.some((t) => t.locale === "fr") && !texts.some((t) => t.locale === "en" && !t.auto);

/**
 * Copies the draft into the version online, in one go: visitors see the old article or the new one, never a mix.
 * `at` in the future schedules it. Without `at`, an article already online keeps its date.
 * The automatic English follows: at once when every sentence is already known, otherwise a moment later, on its own. The
 * French never waits for it, and the former English stays online meanwhile.
 */
type Published = { version: number; publishedAt: string; english: "done" | "pending" | "failed" | null };
export async function publishArticle(raw: unknown): Promise<Result<Published>> {
  return run(z.object({ id: uuid, version: z.int(), at: z.iso.datetime().nullable() }), raw, async (d) => {
    const now = new Date();
    let french: typeof articleTranslation.$inferSelect | undefined;
    const out = await db().transaction(async (tx): Promise<Result<Published>> => {
      const [a] = await tx.select().from(article).where(eq(article.id, d.id)).for("update");
      if (!a) return GONE;
      if (a.version !== d.version) return fail("conflict", "Cet article a été modifié ailleurs. Rechargez la page avant de publier.", { version: a.version });
      const all = await tx.select().from(articleTranslation).where(eq(articleTranslation.articleId, d.id));
      const follow = followsFrench(all);
      if (follow) french = all.find((t) => t.locale === "fr");
      const texts = follow ? all.filter((t) => t.locale === "fr") : all;
      for (const t of texts) {
        const lacks = missing(a, t);
        if (lacks.length) return fail("missing", `Pour publier, il manque ${lacks.map((l) => l.text).join(", ").replace(/, ([^,]*)$/, " et $1")}${texts.length > 1 ? ` (version ${LANGUAGE[t.locale]})` : ""}.`, { fields: Object.fromEntries(lacks.map((l) => [l.field, t.locale])) });
        if (isDraftSlug(t.slug)) return fail("missing", "Choisissez l'adresse de l'article.", { fields: { slug: t.locale } });
      }
      const publishedAt = d.at ? new Date(d.at) : a.status === "published" && a.publishedAt ? a.publishedAt : now;
      const tagIds = (await tx.select({ id: articleTag.tagId }).from(articleTag).where(eq(articleTag.articleId, d.id))).map((t) => t.id);
      const frame = { categoryId: a.categoryId, coverId: a.coverId, tagIds, publishedAt, updatedAt: now };
      for (const t of texts) await putLive(tx, d.id, t.locale, t, frame);
      const kept = [...texts.map((t) => t.locale), ...(follow ? ["en" as const] : [])];
      await tx.delete(articleLive).where(and(eq(articleLive.articleId, d.id), sql`${articleLive.locale}::text <> all(${sql.param(kept)}::text[])`));
      if (follow) await tx.update(articleLive).set(frame).where(and(eq(articleLive.articleId, d.id), eq(articleLive.locale, "en")));
      const [row] = await tx.update(article).set({ status: "published", publishedAt, updatedAt: now, version: sql`${article.version} + 1`, translation: follow ? "pending" : null, translationNote: null, translationAt: now }).where(eq(article.id, d.id)).returning({ version: article.version });
      return { ok: true, version: row!.version, publishedAt: publishedAt.toISOString(), english: follow ? "pending" : null };
    });
    if (!out.ok) return out;
    const told = { ...out };
    const fr = french as typeof articleTranslation.$inferSelect | undefined; // set inside the transaction
    if (fr && await isKnown(cut(fr, fr.content))) { const how = await makeEnglish(d.id, now, true); told.english = how === "old" ? "pending" : how; }
    after(async () => {
      refreshBlog();
      if (told.english === "pending") { await makeEnglish(d.id, now, true); refreshBlog(); }
      await nameInEnglish();
    });
    return told;
  });
}

/* ---------- Automatic English ---------- */

/** Translates now: what is online when `live`, otherwise the draft, to read it before publishing. Also takes back an English written by hand. */
export async function translateArticle(raw: unknown): Promise<Result> {
  return run(z.object({ id: uuid, live: z.boolean() }), raw, async (d) => {
    if (!canTranslate()) return fail("failed", "Aucun service de traduction n'est relié. Les étapes sont dans docs/BLOG.md.");
    const now = new Date();
    const go = await db().transaction(async (tx) => {
      const [a] = await tx.update(article).set({ translation: "pending", translationNote: null, translationAt: now }).where(eq(article.id, d.id)).returning({ status: article.status });
      const [en] = await tx.select().from(articleTranslation).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, "en")));
      if (a && en && !en.auto) {
        const { articleId, locale, words: _w, readingTime: _r, updatedAt: _u, auto: _a, source: _s, ...t } = en;
        await tx.insert(revision).values({ articleId, locale, reason: "replaced", snapshot: t });
        await tx.update(articleTranslation).set({ auto: true }).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, "en")));
      }
      return a;
    });
    if (!go) return GONE;
    after(async () => { await makeEnglish(d.id, now, d.live && go.status === "published"); if (d.live) refreshBlog(); });
    return { ok: true };
  });
}

export type English = { state: "pending" | "failed" | null; note: string | null; live: { locale: "fr" | "en"; slug: string }[]; text: (Omit<TranslationInput, "locale" | "content"> & { content: Doc; auto: boolean }) | null };
export async function readEnglish(raw: unknown): Promise<Result<{ english: English }>> {
  return run(uuid, raw, async (which) => {
    const a = await db().query.article.findFirst({ where: eq(article.id, which), columns: { translation: true, translationNote: true, translationAt: true }, with: { translations: true, live: { columns: { locale: true, slug: true } } } });
    if (!a) return GONE;
    const en = a.translations.find((t) => t.locale === "en");
    return { ok: true, english: { ...englishState(a), live: a.live, text: en ? { slug: en.slug, title: en.title, subtitle: en.subtitle, description: en.description, seoTitle: en.seoTitle, seoDescription: en.seoDescription, content: en.content, auto: en.auto } : null } };
  });
}

/** Forgets what changed since the last publication. The abandoned text goes to the history. */
export async function discardChanges(raw: unknown): Promise<Result> {
  return run(uuid, raw, (which) => db().transaction(async (tx): Promise<Result> => {
    const [a] = await tx.select().from(article).where(eq(article.id, which)).for("update");
    const online = await tx.select().from(articleLive).where(eq(articleLive.articleId, which));
    if (!a || !online.length) return fail("gone", "Cet article n'est pas en ligne.");
    const drafts = await tx.select().from(articleTranslation).where(eq(articleTranslation.articleId, which));
    for (const { articleId, locale, words: _w, readingTime: _r, updatedAt: _u, auto: _a, source: _s, ...t } of drafts) await tx.insert(revision).values({ articleId, locale, reason: "replaced", snapshot: { ...t, categoryId: a.categoryId, coverId: a.coverId } });
    await tx.delete(articleTranslation).where(eq(articleTranslation.articleId, which));
    const first = online[0]!, fr = online.find((t) => t.locale === "fr"), auto = !!fr && drafts.some((t) => t.locale === "en" && t.auto);
    await tx.insert(articleTranslation).values(online.map(({ categoryId: _c, coverId: _p, tagIds: _t, search: _s, publishedAt: _d, ...t }) => (t.locale === "en" && auto ? { ...t, auto, source: cut(fr, fr.content).map((p) => p.hash) } : t)));
    await tx.delete(articleTag).where(eq(articleTag.articleId, which));
    if (first.tagIds.length) await tx.insert(articleTag).values(first.tagIds.map((tagId) => ({ articleId: which, tagId })));
    await tx.update(article).set({ categoryId: first.categoryId, coverId: first.coverId, updatedAt: first.updatedAt, version: sql`${article.version} + 1` }).where(eq(article.id, which));
    refresh();
    return { ok: true };
  }));
}

/** Takes the article off the site. The text stays in the studio. */
export async function withdrawArticle(raw: unknown): Promise<Result<{ version: number }>> {
  return run(z.object({ id: uuid, to: z.enum(["draft", "archived"]) }), raw, async (d) => {
    const row = await db().transaction(async (tx) => {
      await tx.delete(articleLive).where(eq(articleLive.articleId, d.id));
      const [r] = await tx.update(article).set({ status: d.to, translation: null, translationAt: null, updatedAt: new Date(), version: sql`${article.version} + 1` }).where(eq(article.id, d.id)).returning({ version: article.version });
      return r;
    });
    after(refreshBlog);
    refresh();
    return row ? { ok: true, version: row.version } : GONE;
  });
}

export async function duplicateArticle(raw: unknown): Promise<Result<{ id: string }>> {
  return run(uuid, raw, async (from) => {
    const copy = await db().transaction(async (tx) => {
      const [a] = await tx.select().from(article).where(eq(article.id, from));
      if (!a) return null;
      const [row] = await tx.insert(article).values({ categoryId: a.categoryId, coverId: a.coverId }).returning({ id: article.id });
      const texts = await tx.select().from(articleTranslation).where(eq(articleTranslation.articleId, from));
      await tx.insert(articleTranslation).values(texts.map((t) => ({ ...t, articleId: row!.id, title: `${t.title || "Sans titre"} (${t.locale === "fr" ? "copie" : "copy"})`.slice(0, LIMIT.title), slug: `brouillon-${row!.id.slice(0, 8)}`, updatedAt: new Date() })));
      const tags = await tx.select({ tagId: articleTag.tagId }).from(articleTag).where(eq(articleTag.articleId, from));
      if (tags.length) await tx.insert(articleTag).values(tags.map((t) => ({ ...t, articleId: row!.id })));
      return row!;
    });
    refresh();
    return copy ? { ok: true, id: copy.id } : GONE;
  });
}

export async function deleteArticle(raw: unknown): Promise<Result> {
  return run(uuid, raw, async (which) => {
    const gone = await db().delete(article).where(eq(article.id, which)).returning({ id: article.id });
    after(refreshBlog);
    refresh();
    return gone.length ? { ok: true } : GONE;
  });
}

/* ---------- Languages ---------- */

export async function addTranslation(raw: unknown): Promise<Result> {
  return run(z.object({ id: uuid, locale: localeSchema }), raw, async (d) => {
    const [from] = await db().select().from(articleTranslation).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, d.locale === "fr" ? "en" : "fr")));
    if (!from) return GONE;
    // Starts from the text to translate, at an address of its own.
    await db().insert(articleTranslation).values({ ...from, auto: false, source: [], locale: d.locale, slug: `brouillon-${d.id.slice(0, 8)}`, seoTitle: "", seoDescription: "", updatedAt: new Date() }).onConflictDoNothing();
    await db().update(article).set({ updatedAt: new Date(), version: sql`${article.version} + 1` }).where(eq(article.id, d.id));
    refresh();
    return { ok: true };
  });
}
export async function removeTranslation(raw: unknown): Promise<Result> {
  return run(z.object({ id: uuid, locale: localeSchema }), raw, (d) => db().transaction(async (tx): Promise<Result> => {
    const all = await tx.select({ locale: articleTranslation.locale }).from(articleTranslation).where(eq(articleTranslation.articleId, d.id));
    if (all.length < 2) return fail("invalid", "Un article garde au moins une langue.");
    await tx.delete(articleTranslation).where(and(eq(articleTranslation.articleId, d.id), eq(articleTranslation.locale, d.locale)));
    await tx.update(article).set({ updatedAt: new Date(), version: sql`${article.version} + 1` }).where(eq(article.id, d.id));
    refresh();
    return { ok: true };
  }));
}

/* ---------- Categories and tags ---------- */

const name = z.string().trim().min(1).max(60), optional = z.string().trim().max(60);
const afterNames = () => { after(async () => { await nameInEnglish(); refreshBlog(); }); refresh(); };
const slugOf = (s: string) => slugify(s) || "sans-nom";

export async function saveCategory(raw: unknown): Promise<Result<{ id: string }>> {
  return run(z.object({ id: uuid.optional(), nameFr: name, nameEn: optional, slug: slugSchema.optional() }), raw, async ({ id: which, slug, ...names }) => {
    const [was] = which ? await db().select().from(category).where(eq(category.id, which)) : [];
    if (was && was.nameFr !== names.nameFr && was.nameEn === names.nameEn) names.nameEn = ""; // renamed in French only: the English follows
    const [row] = which
      ? await db().update(category).set({ ...names, ...(slug ? { slug } : {}) }).where(eq(category.id, which)).returning({ id: category.id })
      : await db().insert(category).values({ ...names, slug: slug ?? slugOf(names.nameFr), position: sql`(select coalesce(max(position), 0) + 1 from ${category})` }).returning({ id: category.id });
    afterNames();
    return row ? { ok: true, id: row.id } : fail("gone", "Cette catégorie n'existe plus.");
  });
}
export async function orderCategories(raw: unknown): Promise<Result> {
  return run(z.array(uuid).max(200), raw, async (ids) => {
    await db().transaction(async (tx) => { for (const [i, which] of ids.entries()) await tx.update(category).set({ position: i }).where(eq(category.id, which)); });
    after(refreshBlog);
    refresh();
    return { ok: true };
  });
}
export async function deleteCategory(raw: unknown): Promise<Result> {
  return run(uuid, raw, async (which) => { await db().delete(category).where(eq(category.id, which)); after(refreshBlog); refresh(); return { ok: true }; });
}
/** Typing a tag that exists, whatever its accents or capitals, finds it instead of making a second one. */
export async function addTag(raw: unknown): Promise<Result<{ tag: { id: string; nameFr: string } }>> {
  return run(name, raw, async (nameFr) => {
    const [row] = await db().insert(tag).values({ nameFr, slug: slugOf(nameFr) }).onConflictDoUpdate({ target: tag.slug, set: { slug: slugOf(nameFr) } }).returning({ id: tag.id, nameFr: tag.nameFr });
    after(nameInEnglish);
    return { ok: true, tag: row! };
  });
}
export async function saveTag(raw: unknown): Promise<Result> {
  return run(z.object({ id: uuid, nameFr: name, nameEn: optional }), raw, async (d) => {
    const [was] = await db().select().from(tag).where(eq(tag.id, d.id));
    if (was && was.nameFr !== d.nameFr && (was.nameEn ?? "") === d.nameEn) d.nameEn = "";
    await db().update(tag).set({ nameFr: d.nameFr, nameEn: d.nameEn || null, slug: slugOf(d.nameFr) }).where(eq(tag.id, d.id));
    afterNames();
    return { ok: true };
  });
}
export async function deleteTag(raw: unknown): Promise<Result> {
  return run(uuid, raw, (which) => db().transaction(async (tx): Promise<Result> => {
    await tx.update(articleLive).set({ tagIds: sql`array_remove(${articleLive.tagIds}, ${which}::uuid)` }).where(sql`${which}::uuid = any(${articleLive.tagIds})`);
    await tx.delete(tag).where(eq(tag.id, which));
    after(refreshBlog);
    refresh();
    return { ok: true };
  }));
}

/* ---------- Images ---------- */

export async function describeMedia(raw: unknown): Promise<Result> {
  return run(z.object({ id: uuid, alt: z.string().trim().max(300) }), raw, async (d) => {
    const done = await db().update(media).set({ alt: d.alt, altEn: "" }).where(eq(media.id, d.id)).returning({ id: media.id });
    after(async () => { await nameInEnglish(); refreshBlog(); });
    return done.length ? { ok: true } : fail("gone", "Cette image n'existe plus.");
  });
}
export async function deleteMedia(raw: unknown): Promise<Result> {
  return run(uuid, raw, async (which) => {
    const used = await mediaUse(which);
    if (used.length) return fail("invalid", `Cette image sert encore dans : ${used.slice(0, 3).join(", ")}${used.length > 3 ? "…" : ""}.`);
    const [row] = await db().delete(media).where(inArray(media.id, [which])).returning();
    if (row) await discard([row.key, ...row.sizes.map((s) => s.key)]).catch((error) => console.error("Media files left behind", row.id, error));
    refresh();
    return { ok: true };
  });
}
