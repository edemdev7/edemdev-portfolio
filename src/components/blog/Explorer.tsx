"use client";
import { Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import type { Results, Term } from "@/lib/blog/public";
import { ArticleCard } from "./ArticleCard";

type Filter = { q: string; category: string; tag: string };
const NONE: Filter = { q: "", category: "", tag: "" };
const KEYS = ["q", "category", "tag"] as const;
const any = (f: Filter) => KEYS.some((k) => f[k].trim());

/**
 * The first page comes from the server, complete without script. Search, filters and the following pages are then asked for
 * here, and written in the address: a search can be shared, and the back button finds the same list again.
 */
export function Explorer({ locale, first, categories, tags }: { locale: Locale; first: Results; categories: Term[]; tags: Term[] }) {
  const d = ui(locale).blog;
  const [filter, setFilter] = useState(NONE), [list, setList] = useState(first), [state, setState] = useState<"" | "busy" | "more" | "failed">("");
  const turn = useRef(0), timer = useRef(0), wanted = useRef({ filter: NONE, page: 1 });

  const fetchPage = useCallback(async (f: Filter, page: number): Promise<Results> => {
    const p = new URLSearchParams({ locale, page: String(page) });
    for (const k of KEYS) if (f[k].trim()) p.set(k, f[k].trim());
    const r = await fetch(`/api/blog?${p}`);
    if (!r.ok) throw new Error(String(r.status));
    return await r.json() as Results;
  }, [locale]);

  const show = useCallback(async (f: Filter, page: number, from?: Results) => {
    const mine = ++turn.current;
    wanted.current = { filter: f, page };
    const p = new URLSearchParams();
    for (const k of KEYS) if (f[k].trim()) p.set(k, f[k].trim());
    if (page > 1) p.set("page", String(page));
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
    if (!any(f) && page === 1) { setList(first); setState(""); return; }
    setState(from ? "more" : "busy");
    try {
      // Coming back to a long list asks for all its pages at once.
      const start = from ? page : 1, pages = await Promise.all(Array.from({ length: page - start + 1 }, (_, i) => (!any(f) && start + i === 1 ? first : fetchPage(f, start + i))));
      if (mine !== turn.current) return;
      const cards = [...(from?.cards ?? []), ...pages.flatMap((x) => x.cards)];
      setList({ ...pages.at(-1)!, cards: cards.filter((c, i) => cards.findIndex((x) => x.slug === c.slug) === i) });
      setState("");
    } catch { if (mine === turn.current) setState("failed"); }
  }, [fetchPage, first]);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search), f = { q: p.get("q")?.slice(0, 80) ?? "", category: p.get("category") ?? "", tag: p.get("tag") ?? "" };
    const page = Math.min(12, Math.max(1, Math.trunc(Number(p.get("page"))) || 1));
    if (any(f) || page > 1) { setFilter(f); void show(f, page); }
    return () => window.clearTimeout(timer.current);
  }, [show]);

  const change = (part: Partial<Filter>, wait = 0) => {
    const f = { ...filter, ...part };
    setFilter(f);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void show(f, 1), wait);
  };
  const on = any(filter), lead = !on ? list.cards[0] : undefined, rest = lead ? list.cards.slice(1) : list.cards;

  return (
    <div className="shell pb-[clamp(4rem,9vw,8rem)] pt-10">
      <div className="radio-bar" role="search">
        <label className="radio-search"><Search size={20} aria-hidden /><input type="search" value={filter.q} maxLength={80} placeholder={d.search} aria-label={d.search} enterKeyHint="search" onChange={(e) => change({ q: e.target.value }, 260)} />{filter.q && <button type="button" aria-label={d.clear} onClick={() => change({ q: "" })}><X size={18} aria-hidden /></button>}</label>
        {categories.length > 1 && <div role="group" aria-label={d.categories} className="radio-dial">{[{ slug: "", name: d.all }, ...categories].map((c) => <button key={c.slug} type="button" aria-pressed={filter.category === c.slug} onClick={() => change({ category: c.slug })}>{c.name}</button>)}</div>}
      </div>
      {tags.length > 0 && <div role="group" aria-label={d.tags} className="radio-tags">{tags.map((t) => <button key={t.slug} type="button" aria-pressed={filter.tag === t.slug} onClick={() => change({ tag: filter.tag === t.slug ? "" : t.slug })}>{t.name}</button>)}</div>}

      <p role="status" className="radio-found">{state === "busy" ? d.loading : on && state !== "failed" ? d.found(list.total) : ""}{on && state !== "busy" && <button type="button" className="link ms-4 min-h-11" onClick={() => change(NONE)}>{d.clear}</button>}</p>
      {state === "failed" && <div role="alert" className="radio-failed"><p>{d.failed}</p><button type="button" className="btn btn-line mt-4" onClick={() => void show(wanted.current.filter, wanted.current.page)}>{d.retry}</button></div>}

      <div className="transition-opacity duration-200" style={{ opacity: state === "busy" ? 0.45 : 1 }} aria-busy={state === "busy"}>
        {lead && <ArticleCard c={lead} locale={locale} lead={d.latest} eager />}
        <div className="radio-grid">{rest.map((c) => <ArticleCard key={c.slug} c={c} locale={locale} />)}</div>
      </div>
      {list.page < list.pages && state !== "failed" && <p className="mt-14 text-center"><button type="button" className="btn btn-line" disabled={state !== ""} onClick={() => void show(filter, list.page + 1, list)}>{state === "more" ? d.loading : d.more}</button></p>}
    </div>
  );
}
