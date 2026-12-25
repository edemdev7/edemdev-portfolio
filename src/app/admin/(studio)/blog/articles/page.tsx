import type { Metadata } from "next";
import Link from "next/link";
import { ArticleRows } from "@/components/admin/ArticleRows";
import { Filters } from "@/components/admin/Filters";
import { NewArticle } from "@/components/admin/NewArticle";
import { requireAdmin } from "@/lib/admin";
import { countArticles, listArticles, listCategories } from "@/lib/blog/queries";

export const metadata: Metadata = { title: "Articles" };

export default async function Articles({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams, one = (k: string) => { const v = params[k]; return typeof v === "string" ? v.slice(0, 80) : ""; };
  const f = { q: one("q"), etat: one("etat"), categorie: one("categorie") };
  const [n, categories, list] = await Promise.all([countArticles(), listCategories(), listArticles({ q: f.q, state: f.etat, category: f.categorie, page: Number(one("page")) || 1 })]);
  const to = (page: number) => `/admin/blog/articles?${new URLSearchParams([...Object.entries(f).filter(([, v]) => v), ["page", String(page)]])}`;
  return (
    <>
      <div className="st-head"><h1 className="st-title">Articles</h1><NewArticle /></div>
      {n.all > 0 && <Filters categories={categories.map((c) => ({ id: c.id, name: c.nameFr }))} states={[{ id: "", name: "Tous", n: n.all }, { id: "published", name: "Publiés", n: n.published }, { id: "scheduled", name: "Programmés", n: n.scheduled }, { id: "draft", name: "Brouillons", n: n.draft }, { id: "archived", name: "Archivés", n: n.archived }]} />}
      {list.rows.length ? <ArticleRows rows={list.rows} /> : <p className="mt-10 text-soft">{n.all ? "Aucun article ne correspond." : "Aucun article pour l'instant."}</p>}
      {list.pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-4">{list.page > 1 && <Link href={to(list.page - 1)} className="sbtn">Précédents</Link>}<span className="text-soft">Page {list.page} sur {list.pages}</span>{list.page < list.pages && <Link href={to(list.page + 1)} className="sbtn">Suivants</Link>}</nav>}
    </>
  );
}
