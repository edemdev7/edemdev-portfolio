import type { Metadata } from "next";
import { Taxonomy } from "@/components/admin/Taxonomy";
import { requireAdmin } from "@/lib/admin";
import { canTranslate } from "@/lib/translate/engine";
import { listCategories, listTags } from "@/lib/blog/queries";

export const metadata: Metadata = { title: "Catégories" };

export default async function Categories() {
  await requireAdmin();
  const [categories, tags] = await Promise.all([listCategories(), listTags()]);
  return <><h1 className="st-title mb-10">Catégories et tags</h1><Taxonomy categories={categories} tags={tags} translator={canTranslate()} /></>;
}
