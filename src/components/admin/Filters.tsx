"use client";
import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/** Search and filters live in the address: a filtered list can be reloaded, bookmarked and reached with the back button. */
export function Filters({ states, categories }: { states: { id: string; name: string; n: number }[]; categories: { id: string; name: string }[] }) {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [busy, start] = useTransition();
  const timer = useRef(0);
  const go = (change: Record<string, string>) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k);
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const state = params.get("etat") ?? "";
  return (
    <div className="filters" data-busy={busy || undefined}>
      <div role="group" aria-label="Statut" className="seg">{states.map((s) => <button key={s.id} type="button" aria-pressed={state === s.id} onClick={() => go({ etat: s.id })}>{s.name} <span>{s.n}</span></button>)}</div>
      <div className="flex flex-wrap gap-3">
        <label className="search"><Search size={18} aria-hidden /><input type="search" value={q} placeholder="Rechercher un article" aria-label="Rechercher un article" onChange={(e) => { const v = e.target.value; setQ(v); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => go({ q: v.trim() }), 300); }} /></label>
        {categories.length > 0 && <select aria-label="Catégorie" value={params.get("categorie") ?? ""} onChange={(e) => go({ categorie: e.target.value })} className="select"><option value="">Toutes les catégories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      </div>
    </div>
  );
}
