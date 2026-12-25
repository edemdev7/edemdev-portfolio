import { relations, sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, customType, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });
const now = (name: string) => time(name).notNull().defaultNow();
const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

/* ---------- Account and sessions (names and fields expected by Better Auth) ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Only "admin" opens the studio. Never writable through the API (see lib/auth.ts). */
  role: text("role").notNull().default("none"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: time("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: time("access_token_expires_at"),
  refreshTokenExpiresAt: time("refresh_token_expires_at"),
  scope: text("scope"),
  /** Hashed (scrypt). The password itself is never stored. */
  password: text("password"),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: time("expires_at").notNull(),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

export const twoFactor = pgTable("two_factor", {
  id: text("id").primaryKey(),
  /** Both encrypted with BETTER_AUTH_SECRET. */
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: time("locked_until"),
}, (t) => [index("two_factor_user_idx").on(t.userId)]);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- Articles ---------- */

export const articleStatus = pgEnum("article_status", ["draft", "published", "archived"]);
export const localeEnum = pgEnum("locale", ["fr", "en"]);

/** Tiptap document. Stored as structure, never as HTML: the design can change without touching the articles. */
export type Doc = { type: "doc"; content?: unknown[] };

export const category = pgTable("category", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameFr: text("name_fr").notNull(),
  nameEn: text("name_en").notNull(),
  position: smallint("position").notNull().default(0),
  createdAt: now("created_at"),
});

export const tag = pgTable("tag", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameFr: text("name_fr").notNull(),
  nameEn: text("name_en"),
  createdAt: now("created_at"),
});

/** `key` is a path in the storage, not an address: the files can move to another host without touching an article. */
export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  mime: text("mime").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  /** Smaller copies made on import. */
  sizes: jsonb("sizes").$type<{ width: number; key: string; bytes: number }[]>().notNull().default([]),
  alt: text("alt").notNull().default(""),
  /** Written by the automatic translation. Emptied when `alt` changes. */
  altEn: text("alt_en").notNull().default(""),
  originalName: text("original_name").notNull().default(""),
  sha256: text("sha256").notNull(),
  createdAt: now("created_at"),
}, (t) => [index("media_sha_idx").on(t.sha256)]);

/** What is being written. Visitors never read these two tables: they only see `article_live`. */
export const article = pgTable("article", {
  id: uuid("id").primaryKey().defaultRandom(),
  status: articleStatus("status").notNull().default("draft"),
  categoryId: uuid("category_id").references(() => category.id, { onDelete: "set null" }),
  coverId: uuid("cover_id").references(() => media.id, { onDelete: "set null" }),
  /** In the future: scheduled. */
  publishedAt: time("published_at"),
  /** The automatic English version: null when nothing is expected. */
  translation: text("translation").$type<"pending" | "failed">(),
  translationNote: text("translation_note"),
  translationAt: time("translation_at"),
  /** Grows with each save, so two open tabs cannot silently overwrite each other. */
  version: integer("version").notNull().default(1),
  createdAt: now("created_at"),
  updatedAt: now("updated_at"),
}, (t) => [index("article_status_idx").on(t.status, t.updatedAt)]);

export const articleTranslation = pgTable("article_translation", {
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull().default(""),
  subtitle: text("subtitle").notNull().default(""),
  description: text("description").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  content: jsonb("content").$type<Doc>().notNull().default({ type: "doc", content: [] }),
  words: integer("words").notNull().default(0),
  readingTime: smallint("reading_time").notNull().default(1),
  /** Made by the automatic translation: it follows the French text. */
  auto: boolean("auto").notNull().default(false),
  /** The French pieces it was made from, in order (see lib/translate/pieces.ts). */
  source: text("source").array().notNull().default(sql`'{}'::text[]`),
  updatedAt: now("updated_at"),
}, (t) => [primaryKey({ columns: [t.articleId, t.locale] }), uniqueIndex("article_translation_slug_idx").on(t.locale, t.slug)]);

/**
 * Every sentence already translated, found again by the fingerprint of its French original. Only what changed is sent to the
 * translation service, and a correction made by hand is used as long as its French paragraph stays the same.
 */
export const translationMemory = pgTable("translation_memory", {
  hash: text("hash").primaryKey(),
  target: jsonb("target").$type<string | unknown[]>().notNull(),
  byHand: boolean("by_hand").notNull().default(false),
  usedAt: now("used_at"),
});

export const articleTag = pgTable("article_tag", {
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  tagId: uuid("tag_id").notNull().references(() => tag.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.articleId, t.tagId] }), index("article_tag_tag_idx").on(t.tagId)]);

/** The version online: a copy made when Edem publishes or updates. A draft cannot leak, it is not here. */
export const articleLive = pgTable("article_live", {
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  description: text("description").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  content: jsonb("content").$type<Doc>().notNull(),
  categoryId: uuid("category_id").references(() => category.id, { onDelete: "set null" }),
  coverId: uuid("cover_id").references(() => media.id, { onDelete: "set null" }),
  tagIds: uuid("tag_ids").array().notNull().default(sql`'{}'::uuid[]`),
  words: integer("words").notNull().default(0),
  readingTime: smallint("reading_time").notNull().default(1),
  /** Title, description and text, without accents. */
  search: tsvector("search").notNull().default(sql`''::tsvector`),
  publishedAt: time("published_at").notNull(),
  updatedAt: now("updated_at"),
}, (t) => [
  primaryKey({ columns: [t.articleId, t.locale] }),
  uniqueIndex("article_live_slug_idx").on(t.locale, t.slug),
  index("article_live_date_idx").on(t.locale, t.publishedAt.desc()),
  index("article_live_search_idx").using("gin", t.search),
  index("article_live_tags_idx").using("gin", t.tagIds),
]);

/** History: each publication, and regular points while writing. */
export const revision = pgTable("revision", {
  id: uuid("id").primaryKey().defaultRandom(),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  reason: text("reason").notNull().default("auto"),
  snapshot: jsonb("snapshot").notNull(),
  createdAt: now("created_at"),
}, (t) => [index("revision_article_idx").on(t.articleId, t.locale, t.createdAt.desc())]);

/** Former addresses keep leading to the article. */
export const slugRedirect = pgTable("slug_redirect", {
  locale: localeEnum("locale").notNull(),
  slug: text("slug").notNull(),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  createdAt: now("created_at"),
}, (t) => [primaryKey({ columns: [t.locale, t.slug] })]);

/* ---------- Statistics ---------- */

export const eventType = pgEnum("event_type", ["open", "view", "read", "share"]);

/** One reading of one article. `visitor` is a fingerprint that changes every day; no address is ever stored. */
export const visit = pgTable("visit", {
  id: uuid("id").primaryKey().defaultRandom(),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  visitor: text("visitor").notNull(),
  session: text("session").notNull(),
  day: date("day").notNull(),
  /** Active seconds and furthest point reached, in percent. */
  seconds: integer("seconds").notNull().default(0),
  progress: smallint("progress").notNull().default(0),
  referrer: text("referrer"),
  device: text("device"),
  startedAt: now("started_at"),
  updatedAt: now("updated_at"),
}, (t) => [
  uniqueIndex("visit_session_idx").on(t.articleId, t.session),
  index("visit_day_idx").on(t.day, t.articleId),
  check("visit_progress", sql`${t.progress} between 0 and 100`),
]);

export const event = pgTable("event", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  type: eventType("type").notNull(),
  visitor: text("visitor").notNull(),
  session: text("session").notNull(),
  day: date("day").notNull(),
  metadata: jsonb("metadata").$type<Record<string, string | number>>().notNull().default({}),
  createdAt: now("created_at"),
}, (t) => [
  // The database itself refuses to count twice, whatever the page sends.
  uniqueIndex("event_open_once").on(t.articleId, t.session).where(sql`${t.type} = 'open'`),
  uniqueIndex("event_view_once").on(t.articleId, t.visitor, t.day).where(sql`${t.type} = 'view'`),
  uniqueIndex("event_read_once").on(t.articleId, t.session).where(sql`${t.type} = 'read'`),
  index("event_day_idx").on(t.day, t.type),
  index("event_article_idx").on(t.articleId, t.type, t.day),
]);

/** Daily totals: kept when old events are cleared. */
export const dailyStat = pgTable("daily_stat", {
  day: date("day").notNull(),
  articleId: uuid("article_id").notNull().references(() => article.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  opens: integer("opens").notNull().default(0),
  views: integer("views").notNull().default(0),
  visitors: integer("visitors").notNull().default(0),
  reads: integer("reads").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  seconds: bigint("seconds", { mode: "number" }).notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.articleId, t.locale] })]);

export const articleRelations = relations(article, ({ one, many }) => ({
  category: one(category, { fields: [article.categoryId], references: [category.id] }),
  cover: one(media, { fields: [article.coverId], references: [media.id] }),
  translations: many(articleTranslation),
  live: many(articleLive),
  tags: many(articleTag),
}));
export const translationRelations = relations(articleTranslation, ({ one }) => ({ article: one(article, { fields: [articleTranslation.articleId], references: [article.id] }) }));
export const liveRelations = relations(articleLive, ({ one }) => ({
  article: one(article, { fields: [articleLive.articleId], references: [article.id] }),
  category: one(category, { fields: [articleLive.categoryId], references: [category.id] }),
  cover: one(media, { fields: [articleLive.coverId], references: [media.id] }),
}));
export const articleTagRelations = relations(articleTag, ({ one }) => ({
  article: one(article, { fields: [articleTag.articleId], references: [article.id] }),
  tag: one(tag, { fields: [articleTag.tagId], references: [tag.id] }),
}));
