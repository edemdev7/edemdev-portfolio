import { count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Articles" };

export default async function Blog() {
  const { user } = await requireAdmin();
  const { article } = schema;
  const rows = await db().select({ status: article.status, n: count() }).from(article).groupBy(article.status);
  const [views] = await db().select({ n: count() }).from(schema.event).where(eq(schema.event.type, "view"));
  const n = (s?: string) => rows.filter((r) => !s || r.status === s).reduce((sum, r) => sum + r.n, 0);
  const tally = [["Articles", n()], ["Publiés", n("published")], ["Brouillons", n("draft")], ["Vues", views?.n ?? 0]] as const;
  return (
    <>
      <h1 className="st-title">Bonjour {user.name.split(" ")[0]}</h1>
      <p className="mt-3 max-w-[60ch] text-soft">La base de données et votre accès fonctionnent. Ces chiffres sont lus en direct dans la base.</p>
      <dl className="tally mt-8">{tally.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value.toLocaleString("fr-FR")}</dd></div>)}</dl>
      <p className="mt-8 max-w-[60ch] text-soft">La création d&apos;articles arrive au lot 2, l&apos;éditeur au lot 3.</p>
    </>
  );
}
