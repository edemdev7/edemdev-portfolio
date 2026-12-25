import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { requireAdmin } from "@/lib/admin";
import { getArticle, listCategories, listTags } from "@/lib/blog/queries";
import { site } from "@/config/site";
import { canTranslate, engineName } from "@/lib/translate/engine";

/** The English version is written after the answer, within this time. */
export const maxDuration = 300;
export const metadata: Metadata = { title: "Écrire" };

export default async function Write({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ langue?: string | string[] }> }) {
  const { user } = await requireAdmin();
  const { id } = await params;
  const [article, categories, tags, { langue }] = await Promise.all([getArticle(id), listCategories(), listTags(), searchParams]);
  if (!article) notFound();
  // A newer version, or another language, starts the editor again from the database.
  return <ArticleEditor key={`${article.id}/${article.version}`} article={article} site={site.url} author={user.name} translator={canTranslate() ? engineName() : null} start={langue === "en" ? "en" : "fr"} categories={categories.map((c) => ({ id: c.id, name: c.nameFr, en: c.nameEn }))} tags={tags.map((t) => ({ id: t.id, name: t.nameFr, en: t.nameEn }))} />;
}
