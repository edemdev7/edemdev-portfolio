import type { Metadata } from "next";
import Link from "next/link";
import { ArticleRows } from "@/components/admin/ArticleRows";
import { NewArticle } from "@/components/admin/NewArticle";
import { requireAdmin } from "@/lib/admin";
import { countArticles, countViews, listArticles } from "@/lib/blog/queries";

export const metadata: Metadata = { title: "Accueil" };

export default async function Blog() {
  const { user } = await requireAdmin();
  const [n, views, recent] = await Promise.all([countArticles(), countViews(), listArticles({ limit: 5 })]);
  const tally = [["Publiés", n.published, "?etat=published"], ["Programmés", n.scheduled, "?etat=scheduled"], ["Brouillons", n.draft, "?etat=draft"], ["Vues", views, null]] as const;
  return (
    <>
      <div className="st-head"><h1 className="st-title">Bonjour {user.name.split(" ")[0]}</h1><NewArticle /></div>
      <dl className="tally mt-8">{tally.map(([name, value, to]) => <div key={name}><dt>{to ? <Link href={`/admin/blog/articles${to}`} className="link inline-block py-2">{name}</Link> : <span className="inline-block py-2">{name}</span>}</dt><dd>{value.toLocaleString("fr-FR")}</dd></div>)}</dl>
      {recent.rows.length ? <section className="mt-12"><div className="flex items-baseline justify-between gap-4"><h2>Modifiés récemment</h2><Link href="/admin/blog/articles" className="link py-2">Tous les articles</Link></div><ArticleRows rows={recent.rows} /></section>
        : <p className="mt-10 max-w-[60ch] text-soft">Votre blog est vide. Créez d&apos;abord une <Link href="/admin/blog/categories" className="link">catégorie</Link>, puis écrivez votre premier article.</p>}
    </>
  );
}
