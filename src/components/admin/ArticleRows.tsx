"use client";
import { Copy, EllipsisVertical, FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteArticle, duplicateArticle, withdrawArticle } from "@/lib/blog/actions";
import type { ArticleRow } from "@/lib/blog/queries";
import type { Result } from "@/lib/blog/rules";
import { showDay, showTime } from "@/lib/when";
import { Confirm } from "./Dialog";
import { StateTag } from "./State";

export function ArticleRows({ rows }: { rows: ArticleRow[] }) {
  const router = useRouter();
  const [ask, setAsk] = useState<{ what: "delete" | "withdraw"; row: ArticleRow }>();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const run = (work: () => Promise<Result<object>>, after?: (r: { ok: true } & object) => void) => start(async () => {
    setError("");
    const r = await work().catch(() => ({ ok: false as const, code: "failed" as const, message: "Pas de réponse. Vérifiez votre connexion." }));
    if (!r.ok) return setError(r.message);
    setAsk(undefined);
    after?.(r);
  });

  return (
    <>
      {error && !ask && <p role="alert" className="notice mt-4">{error}</p>}
      <ul className="rows" data-busy={busy || undefined}>
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/blog/articles/${r.id}`} className="row-main">
              <span className="row-pic">{r.cover ? <img src={r.cover.thumb} alt="" loading="lazy" /> : <FileText size={20} aria-hidden />}</span>
              <span className="min-w-0">
                <span className="row-title">{r.title}</span>
                <span className="row-info">{[r.category, r.locales.length > 1 ? "français et anglais" : r.locales[0] === "en" ? "anglais" : null, `${r.words.toLocaleString("fr-FR")} ${r.words > 1 ? "mots" : "mot"}`].filter(Boolean).join(", ")}</span>
              </span>
            </Link>
            <span className="row-state"><StateTag state={r.state} />{r.changed && <span className="text-sm text-soft">Modifié depuis</span>}</span>
            <span className="row-date">{r.state === "scheduled" ? `Le ${showTime(r.publishedAt!)}` : r.state === "published" ? showDay(r.publishedAt!) : `Modifié le ${showDay(r.updatedAt)}`}{r.state === "published" && <span className="block">{r.views.toLocaleString("fr-FR")} {r.views > 1 ? "vues" : "vue"}</span>}</span>
            <Menu label={`Actions pour ${r.title}`}>
              <button type="button" onClick={() => run(() => duplicateArticle(r.id), (x) => router.push(`/admin/blog/articles/${(x as unknown as { id: string }).id}`))}><Copy size={17} aria-hidden />Dupliquer</button>
              {(r.state === "published" || r.state === "scheduled") && <button type="button" onClick={() => setAsk({ what: "withdraw", row: r })}>Retirer du site</button>}
              {r.state === "archived" ? <button type="button" onClick={() => run(() => withdrawArticle({ id: r.id, to: "draft" }))}>Remettre en brouillon</button> : r.state === "draft" && <button type="button" onClick={() => run(() => withdrawArticle({ id: r.id, to: "archived" }))}>Archiver</button>}
              <button type="button" className="danger" onClick={() => setAsk({ what: "delete", row: r })}><Trash2 size={17} aria-hidden />Supprimer</button>
            </Menu>
          </li>
        ))}
      </ul>
      <Confirm open={ask?.what === "delete"} title="Supprimer cet article ?" action="Supprimer définitivement" danger busy={busy} error={error} onClose={() => { setAsk(undefined); setError(""); }} onConfirm={() => run(() => deleteArticle(ask!.row.id))}>
        <p><strong className="text-ink">{ask?.row.title}</strong>, son historique et ses statistiques seront effacés. Cette action ne peut pas être annulée.</p>
        {(ask?.row.state === "published" || ask?.row.state === "scheduled") && <p className="mt-3">Il est en ligne : son adresse ne fonctionnera plus. Pour le garder dans le studio, choisissez plutôt « Retirer du site ».</p>}
      </Confirm>
      <Confirm open={ask?.what === "withdraw"} title="Retirer cet article du site ?" action="Retirer du site" busy={busy} error={error} onClose={() => { setAsk(undefined); setError(""); }} onConfirm={() => run(() => withdrawArticle({ id: ask!.row.id, to: "draft" }))}>
        <p>Les visiteurs ne pourront plus lire <strong className="text-ink">{ask?.row.title}</strong>. Il redeviendra un brouillon.</p>
      </Confirm>
    </>
  );
}

export function Menu({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={ref} className="menu">
      <button type="button" className="icon-btn" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}><EllipsisVertical size={20} aria-hidden /></button>
      {open && <div className="menu-in" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
