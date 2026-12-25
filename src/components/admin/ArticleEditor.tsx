"use client";
import { ArrowLeft, Check, CloudOff, Columns2, Eye, ImagePlus, LoaderCircle, PenLine, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useCallback, useDeferredValue, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { Doc } from "@/db/schema";
import { addTag, addTranslation, articleVersion, deleteArticle, describeMedia, discardChanges, duplicateArticle, publishArticle, readEnglish, removeTranslation, saveDraft, translateArticle, withdrawArticle } from "@/lib/blog/actions";
import type { ArticleFull, MediaItem } from "@/lib/blog/queries";
import { LIMIT, SLUG, type Fail, type Result } from "@/lib/blog/rules";
import { cleanDoc, same } from "@/lib/blog/format";
import { countCharacters, countWords, docText, readingTime, slugify } from "@/lib/blog/text";
import { fromField, showTime, toField } from "@/lib/when";
import { Menu } from "./ArticleRows";
import { Confirm, Dialog } from "./Dialog";
import { ArticleView } from "../blog/ArticleView";
import { createLibrary } from "./editor/library";
import { History } from "./History";
import { MediaPicker } from "./Media";
import { StateTag } from "./State";

/** Loaded with this page only: the lists and the library do not carry the weight of the editor. */
const RichEditor = dynamic(() => import("./editor/RichEditor"), { ssr: false, loading: () => <p className="text-soft" role="status">Ouverture de l&apos;éditeur…</p> });

type Locale = "fr" | "en";
type View = "write" | "both" | "read";
type Text = { slug: string; title: string; subtitle: string; description: string; seoTitle: string; seoDescription: string; content: Doc; auto: boolean };
type Draft = { categoryId: string | null; cover: MediaItem | null; tagIds: string[]; texts: Partial<Record<Locale, Text>> };
type Saving = { kind: "saved" | "waiting" | "saving" } | { kind: "error"; fail: Fail };
type Named = { id: string; name: string; en?: string | null };

const NAMES = { fr: "Français", en: "Anglais" } as const;
const OFFLINE: Fail = { ok: false, code: "failed", message: "La connexion est coupée." };
const isDraftSlug = (s: string) => /^brouillon-[0-9a-f]{8}$/.test(s);
const read = (a: ArticleFull): Draft => ({ categoryId: a.categoryId, cover: a.cover, tagIds: a.tagIds, texts: Object.fromEntries(a.translations.map(({ locale, content, ...t }) => [locale, { ...t, content: cleanDoc(content) ?? content }])) });
const call = <T extends object>(p: Promise<Result<T>>): Promise<Result<T>> => p.catch(() => OFFLINE);

/** The texts Edem writes: the automatic English comes from the server, unless he is correcting it. */
const own = (texts: Draft["texts"], hand?: boolean) => Object.fromEntries(Object.entries(texts).filter(([, t]) => !t!.auto || hand).map(([l, { auto: _, ...t }]) => [l, t]));

/** Mirrors unsaved text on this device: a lost connection, a closed tab or a flat battery loses nothing. */
const shelf = {
  put(id: string, version: number, draft: Draft, hand: boolean) { try { localStorage.setItem(`studio:${id}`, JSON.stringify({ version, draft, hand, at: Date.now() })); } catch { /* full or refused: the server copy remains */ } },
  get(id: string) {
    try {
      const kept = JSON.parse(localStorage.getItem(`studio:${id}`) ?? "null") as { version: number; draft: Draft; hand?: boolean; at: number } | null;
      return kept && Object.values(kept.draft.texts).every((t) => cleanDoc(t?.content)) ? kept : null;
    } catch { return null; }
  },
  drop(id: string) { try { localStorage.removeItem(`studio:${id}`); } catch { /* nothing to drop */ } },
};

export function ArticleEditor({ article, categories, tags, site, author, translator, start: first }: { article: ArticleFull; categories: Named[]; tags: Named[]; site: string; author: string; translator: string | null; start: Locale }) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => read(article));
  const [locale, setLocale] = useState<Locale>(article.translations.some((t) => t.locale === first) || (first === "en" && translator) ? first : article.translations[0]!.locale);
  const [status, setStatus] = useState({ state: article.state, publishedAt: article.publishedAt, changed: article.changed, live: article.live });
  const [saving, setSaving] = useState<Saving>({ kind: "saved" });
  const [taken, setTaken] = useState<string[]>([]);
  const [found, setFound] = useState<ReturnType<typeof shelf.get>>(null);
  const [problem, setProblem] = useState<Fail>();
  const [done, setDone] = useState("");
  const [open, setOpen] = useState<"" | "cover" | "when" | "delete" | "withdraw" | "discard" | "language" | "history">("");
  const [view, setView] = useState<View>("write");
  const [seed, setSeed] = useState(0); // changes when the text is replaced from outside the editor
  const [seedEn, setSeedEn] = useState(0); // the same for the English alone: the French keeps its cursor and its undo
  const [library] = useState(() => createLibrary(article.media));
  const media = useSyncExternalStore(library.listen, library.list, library.list);
  const [busy, start] = useTransition();
  const locales = (["fr", "en"] as const).filter((l) => draft.texts[l]);
  const [english, setEnglish] = useState(article.english);
  const absent = !draft.texts[locale]; // the automatic English, before its first translation
  const text = draft.texts[locale] ?? draft.texts.fr ?? draft.texts.en!;

  /* ---------- Saving ---------- */

  const now = useRef({ draft, version: article.version, saved: Object.fromEntries(article.translations.map((t) => [t.locale, t.slug])) as Partial<Record<Locale, string>>, taken: [] as string[], hand: false, edits: 0, stored: 0, timer: 0, flying: null as Promise<boolean> | null, stop: false });

  const save = useCallback(async (replacing = false): Promise<boolean> => {
    const n = now.current;
    window.clearTimeout(n.timer);
    if (n.flying) { await n.flying; if (!replacing && n.edits === n.stored) return true; }
    if ((n.stop && !replacing) || (n.edits === n.stored && !replacing)) return n.edits === n.stored;
    const turn = n.edits, sent = n.draft, hand = n.hand;
    const goodSlug = (l: Locale, s: string) => (SLUG.test(s) && s.length <= LIMIT.slug && !n.taken.includes(`${l}/${s}`) ? s : n.saved[l]!);
    const translations = (Object.entries(sent.texts) as [Locale, Text][]).filter(([, t]) => !t.auto || hand).map(([l, { slug, auto: _, ...t }]) => ({ ...t, locale: l, slug: goodSlug(l, slug) }));
    setSaving({ kind: "saving" });
    const work = (async () => {
      const r = await call(saveDraft({ id: article.id, version: n.version, categoryId: sent.categoryId, coverId: sent.cover?.id ?? null, tagIds: sent.tagIds, translations, replacing }));
      if (r.ok) {
        n.version = r.version; n.stored = turn; n.stop = false;
        for (const t of translations) n.saved[t.locale] = t.slug;
        if (r.english === "hand" && n.draft.texts.en?.auto) { n.draft = { ...n.draft, texts: { ...n.draft.texts, en: { ...n.draft.texts.en, auto: false } } }; setDraft(n.draft); }
        if (n.edits === turn) n.hand = false;
        if (n.edits === turn) { shelf.drop(article.id); setSaving({ kind: "saved" }); } else shelf.put(article.id, n.version, n.draft, n.hand);
        setStatus((s) => (s.live.length ? { ...s, changed: true } : s));
        return true;
      }
      const l = r.fields?.slug as Locale | undefined, at = translations.find((t) => t.locale === l);
      if (at) { // Everything else must still be saved: the refused address waits for another one.
        n.taken.push(`${l}/${at.slug}`); setTaken([...n.taken]);
        return false;
      }
      if (r.code === "conflict") { n.stop = true; if (r.version) latest.current = r.version; }
      setSaving({ kind: "error", fail: r });
      return false;
    })();
    n.flying = work;
    const ok = await work;
    n.flying = null;
    if (!ok && n.taken.length && !n.stop && translations.some((t) => n.taken.includes(`${t.locale}/${t.slug}`))) return save();
    if (ok && n.edits !== n.stored) n.timer = window.setTimeout(() => void save(), 1200);
    return ok;
  }, [article.id]);
  const latest = useRef(article.version);

  const change = useCallback((next: (d: Draft) => Draft) => {
    const n = now.current;
    n.draft = next(n.draft); n.edits++;
    setDraft(n.draft); setProblem(undefined); setDone("");
    shelf.put(article.id, n.version, n.draft, n.hand);
    if (n.stop) return;
    setSaving((s) => (s.kind === "error" && s.fail.code === "auth" ? s : { kind: "waiting" }));
    window.clearTimeout(n.timer);
    n.timer = window.setTimeout(() => void save(), 1200);
  }, [article.id, save]);
  const write = (part: Partial<Text>) => { if (locale === "en") now.current.hand = true; change((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts[locale]!, ...part } } })); };

  useEffect(() => {
    const n = now.current;
    const left = shelf.get(article.id);
    if (left && !same(own(left.draft.texts, left.hand), own(read(article).texts, left.hand))) setFound(left); else shelf.drop(article.id);
    // The back button, or a tab opened yesterday, can show an old copy.
    const check = async () => {
      if (document.hidden || n.edits !== n.stored || n.flying) return;
      const r = await call(articleVersion(article.id));
      if (r.ok && r.version > n.version && n.edits === n.stored && !n.flying) router.refresh();
    };
    void check();
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void save(); } };
    const leave = (e: BeforeUnloadEvent) => { if (n.edits !== n.stored) { void save(); e.preventDefault(); } };
    const back = () => { if (n.edits !== n.stored) void save(); };
    document.addEventListener("visibilitychange", check); window.addEventListener("keydown", key); window.addEventListener("beforeunload", leave); window.addEventListener("online", back);
    return () => {
      document.removeEventListener("visibilitychange", check); window.removeEventListener("keydown", key); window.removeEventListener("beforeunload", leave); window.removeEventListener("online", back);
      if (n.edits !== n.stored) void save().then((ok) => { if (ok) router.refresh(); });
    };
  }, [article, router, save]);

  /* ---------- Automatic English ---------- */

  const receive = useCallback(async () => {
    const r = await call(readEnglish(article.id)), n = now.current;
    if (!r.ok) return;
    const { text: en, live, ...rest } = r.english;
    setEnglish(rest);
    setStatus((s) => ({ ...s, live }));
    if (rest.state === "pending" || !en || n.hand) return;
    const { content, ...t } = en, clean = cleanDoc(content) ?? content;
    if (same(n.draft.texts.en, { ...t, content: clean })) return;
    n.saved.en = en.slug;
    n.draft = { ...n.draft, texts: { ...n.draft.texts, en: { ...t, content: clean } } };
    setDraft(n.draft); setSeedEn((x) => x + 1);
  }, [article.id]);
  useEffect(() => {
    if (english.state !== "pending") return;
    const timer = window.setInterval(() => { if (!document.hidden) void receive(); }, 2500);
    return () => window.clearInterval(timer);
  }, [english.state, receive]);

  /* ---------- What the buttons do ---------- */

  const online = status.state === "published" || status.state === "scheduled";
  /** Always on a saved text: what is published is what is on screen. */
  const act = (work: () => Promise<Result<object>>, after?: (r: Record<string, unknown>) => void) => start(async () => {
    setProblem(undefined); setDone("");
    if (now.current.edits !== now.current.stored && !(await save())) { setOpen(""); return setProblem({ ok: false, code: "failed", message: "Le texte n'a pas encore pu être enregistré. Réessayez ensuite." }); }
    const r = await call(work());
    if (!r.ok) { setProblem(r); return r.code === "missing" ? setOpen("") : undefined; }
    setOpen("");
    after?.(r as unknown as Record<string, unknown>);
  });
  const slugProblem = (l: Locale) => { const s = (draft.texts[l] ?? text).slug; return !SLUG.test(s) ? "Lettres sans accent, chiffres et tirets seulement." : taken.includes(`${l}/${s}`) ? "Un autre article utilise déjà cette adresse." : ""; };
  const publish = (at: string | null) => {
    const bad = locales.find((l) => !draft.texts[l]!.auto && slugProblem(l));
    if (bad) { setOpen(""); setLocale(bad); return setProblem({ ok: false, code: "missing", message: "Corrigez l'adresse de l'article avant de publier.", fields: { slug: bad } }); }
    act(() => publishArticle({ id: article.id, version: now.current.version, at }), (r) => {
      now.current.version = r.version as number;
      const publishedAt = r.publishedAt as string, later = new Date(publishedAt) > new Date();
      const coming = r.english === "pending" ? " La version anglaise arrive toute seule, vous pouvez fermer cette page." : "";
      setDone(`${status.live.length ? "La version en ligne est à jour." : later ? `Cet article sera publié le ${showTime(publishedAt)}.` : "Article publié."}${coming}`);
      setStatus({ state: later ? "scheduled" : "published", publishedAt, changed: false, live: locales.filter((l) => !draft.texts[l]!.auto || status.live.some((x) => x.locale === l)).map((l) => ({ locale: l, slug: now.current.draft.texts[l]!.slug })) });
      if (r.english) { if (r.english === "pending") setEnglish({ state: "pending", note: null }); else void receive(); }
    });
  };
  const ask = () => act(() => translateArticle({ id: article.id, live: online && !status.changed }), () => setEnglish({ state: "pending", note: null }));
  const lacking = (field: string) => problem?.code === "missing" && field in (problem.fields ?? {}) && (field === "cover" || field === "category" || problem.fields![field] === locale);

  const retitle = (title: string) => {
    // The address follows the title until it is typed by hand or put online.
    const follows = !status.live.some((l) => l.locale === locale) && (isDraftSlug(text.slug) || text.slug === slugify(text.title));
    write({ title, ...(follows && slugify(title) ? { slug: slugify(title) } : {}) });
  };
  const named = (x?: Named) => (x ? (locale === "en" && x.en) || x.name : null);
  const written = docText(text.content), words = countWords(written), letters = countCharacters(written);
  const shown = useDeferredValue(draft).texts[locale] ?? text;
  const other = locale === "fr" ? "en" : "fr";
  const fail = saving.kind === "error" ? saving.fail : undefined;

  return (
    <>
      <h1 className="sr-only">Écrire un article</h1>
      <div className="ed-bar"><div className="flex items-center gap-3">
        <Link href="/admin/blog/articles" className="icon-btn ed-back" aria-label="Retour aux articles"><ArrowLeft size={20} aria-hidden /></Link>
        <StateTag state={status.state} />
        <span className="ed-save" role="status" data-kind={saving.kind}>
          {saving.kind === "saved" ? <><Check size={17} aria-hidden /><span>{status.changed ? "Enregistré, pas encore en ligne" : "Toutes les modifications sont enregistrées"}</span></> : saving.kind === "error" ? <><CloudOff size={17} aria-hidden /><span>Non enregistré</span></> : <><LoaderCircle size={17} aria-hidden /><span>Enregistrement en cours</span></>}
        </span>
        <span className="ed-views" role="group" aria-label="Affichage">{([["write", "Écrire", PenLine], ["both", "Côte à côte", Columns2], ["read", "Aperçu", Eye]] as const).map(([k, name, Icon]) => <button key={k} type="button" data-view={k} aria-pressed={view === k} onClick={() => { setView(k); window.scrollTo(0, 0); }}><Icon size={19} aria-hidden /><span>{name}</span></button>)}</span>
        <span className="flex items-center gap-2">
          {online && !status.changed ? <span className="hidden text-soft sm:block">À jour</span> : <button type="button" className="sbtn sbtn-main" disabled={busy || fail?.code === "conflict"} onClick={() => (online ? publish(null) : (setProblem(undefined), setOpen("when")))}>{busy ? "Un instant…" : online ? "Mettre à jour" : "Publier"}</button>}
          <Menu label="Autres actions">
            <button type="button" onClick={() => setOpen("history")}>Historique</button>
            {online && <button type="button" onClick={() => { setProblem(undefined); setOpen("when"); }}>Changer la date</button>}
            {online && status.changed && <button type="button" onClick={() => setOpen("discard")}>Revenir à la version en ligne</button>}
            <button type="button" onClick={() => act(() => duplicateArticle(article.id), (r) => router.push(`/admin/blog/articles/${r.id as string}`))}>Dupliquer</button>
            {online ? <button type="button" onClick={() => setOpen("withdraw")}>Retirer du site</button> : <button type="button" onClick={() => act(() => withdrawArticle({ id: article.id, to: status.state === "archived" ? "draft" : "archived" }))}>{status.state === "archived" ? "Remettre en brouillon" : "Archiver"}</button>}
            {locales.length > 1 && !absent && !text.auto && !(translator && locale === "en") && <button type="button" onClick={() => setOpen("language")}>Supprimer la version {locale === "fr" ? "française" : "anglaise"}</button>}
            <button type="button" className="danger" onClick={() => setOpen("delete")}>Supprimer</button>
          </Menu>
        </span>
      </div>
      {found && <div className="notice info mt-2" role="status"><p>Un texte non enregistré du {showTime(new Date(found.at))} a été retrouvé sur cet appareil.</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" className="sbtn" onClick={() => { const f = found; setFound(null); now.current.hand = !!f.hand; change((d) => ({ ...f.draft, texts: Object.fromEntries(Object.entries(d.texts).map(([l, t]) => [l, (t!.auto && !f.hand ? t : f.draft.texts[l as Locale]) ?? t])) })); setSeed((n) => n + 1); }}>Le reprendre</button><button type="button" className="sbtn" onClick={() => { shelf.drop(article.id); setFound(null); }}>L&apos;oublier</button></div></div>}
      {fail && <div className="notice mt-2" role="alert"><p>{fail.message}{fail.code !== "gone" && " Votre texte est gardé sur cet appareil."}</p><div className="mt-3 flex flex-wrap gap-3">
        {fail.code === "conflict" ? <><button type="button" className="sbtn" onClick={() => { shelf.drop(article.id); now.current.edits = now.current.stored; router.refresh(); }}>Prendre l&apos;autre version</button><button type="button" className="sbtn" onClick={() => { now.current.version = latest.current; void save(true); }}>Garder la mienne</button></>
          : <>{fail.code === "auth" && <a className="sbtn" href="/admin/login" target="_blank" rel="noreferrer">Se reconnecter</a>}{fail.code !== "gone" && <button type="button" className="sbtn" onClick={() => void save()}>Réessayer</button>}</>}
      </div></div>}
      {problem && !open && <p className="notice mt-2" role="alert">{problem.message}</p>}
      {done && <p className="notice good mt-2" role="status">{done}</p>}
      {english.state === "failed" && <div className="notice mt-2" role="alert"><p>La version anglaise n&apos;a pas été faite. {english.note} Le français n&apos;est pas touché.</p><button type="button" className="sbtn mt-3" disabled={busy} onClick={ask}>Réessayer la traduction</button></div>}
      </div>

      <div className="ed" data-view={view}>
        <div className="min-w-0 ed-write" hidden={view === "read" && !absent}>
          <div role="group" aria-label="Langue" className="seg mb-6">
            {(translator && draft.texts.fr ? ["fr", "en"] as const : locales).map((l) => <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)}>{NAMES[l]}</button>)}
            {!draft.texts[other] && !(translator && draft.texts.fr) && <button type="button" disabled={busy} onClick={() => act(() => addTranslation({ id: article.id, locale: other }), () => router.replace(`/admin/blog/articles/${article.id}?langue=${other}`, { scroll: false }))}>Ajouter {other === "en" ? "l'anglais" : "le français"}</button>}
          </div>
          {translator && locale === "en" && <div className="ed-auto" role="status">
            {english.state === "pending" ? <p><LoaderCircle size={18} aria-hidden />Traduction en cours. Vous pouvez continuer à écrire en français ou fermer cette page.</p>
              : absent ? <><p>Vous n&apos;avez rien à faire ici : l&apos;anglais s&apos;écrit tout seul à partir du français, au moment de publier.</p><button type="button" className="sbtn" disabled={busy} onClick={ask}>Traduire maintenant</button></>
                : text.auto ? <><p>Traduction automatique ({translator}). Vous pouvez corriger une phrase : votre correction reste, tant que le paragraphe français ne change pas.</p>{status.changed || !online ? <button type="button" className="sbtn" disabled={busy} onClick={ask}>Traduire à nouveau</button> : null}</>
                  : <><p>Cette version anglaise est écrite à la main : elle ne suit pas le français.</p><button type="button" className="sbtn" disabled={busy} onClick={ask}>Traduire automatiquement</button></>}
          </div>}
          {!absent && <div key={locale} lang={locale} inert={locale === "en" && english.state === "pending"}>
            <Grow className="ed-title" label="Titre" placeholder="Titre de l'article" max={LIMIT.title} value={text.title} invalid={lacking("title")} onChange={retitle} />
            <Grow className="ed-sub" label="Sous-titre" placeholder="Sous-titre, facultatif" max={LIMIT.subtitle} value={text.subtitle} onChange={(subtitle) => write({ subtitle })} />
            <RichEditor key={`${locale}/${seed}/${locale === "en" ? seedEn : ""}`} locale={locale} content={text.content} library={library} invalid={lacking("content")} onChange={(content) => write({ content })} />
            <p className="ed-count" role="note">{words.toLocaleString("fr-FR")} {words > 1 ? "mots" : "mot"}, {letters.toLocaleString("fr-FR")} {letters > 1 ? "caractères" : "caractère"}, {readingTime(words)} min de lecture</p>
          </div>}
        </div>

        {view !== "write" && !absent && <section className="ed-preview" aria-label="Aperçu">
          <ArticleView locale={locale} title={shown.title} subtitle={shown.subtitle} author={author} date={status.publishedAt ?? article.updatedAt} category={named(categories.find((c) => c.id === draft.categoryId))} tags={draft.tagIds.flatMap((id) => named(tags.find((t) => t.id === id)) ?? [])} minutes={readingTime(words)} cover={draft.cover} doc={shown.content} media={media} />
        </section>}

        <aside className="ed-side" aria-label="Réglages de l'article" hidden={view !== "write" || absent}>
          <section data-invalid={lacking("cover") || undefined}><h2>Couverture</h2>
            {draft.cover ? <>
              <img src={draft.cover.thumb} alt={draft.cover.alt} className="mt-3 aspect-video w-full rounded object-cover" />
              <Alt key={draft.cover.id} media={draft.cover} onSaved={(alt) => setDraft((d) => (d.cover ? (now.current.draft = { ...now.current.draft, cover: { ...d.cover, alt } }) : d))} />
              <div className="mt-3 flex gap-3"><button type="button" className="sbtn" onClick={() => setOpen("cover")}>Changer</button><button type="button" className="sbtn" onClick={() => change((d) => ({ ...d, cover: null }))}>Retirer</button></div>
            </> : <button type="button" className="ed-drop" onClick={() => setOpen("cover")}><ImagePlus size={22} aria-hidden />Choisir une image</button>}
          </section>
          <section data-invalid={lacking("description") || undefined}><label className="st-field"><span>Description courte</span><textarea rows={4} maxLength={LIMIT.description} value={text.description} onChange={(e) => write({ description: e.target.value })} /></label><p className="mt-1.5 text-sm text-soft">Affichée sur la carte de l&apos;article. {text.description.length} / {LIMIT.description}</p></section>
          <section data-invalid={lacking("category") || undefined}><label className="st-field"><span>Catégorie</span><select value={draft.categoryId ?? ""} onChange={(e) => change((d) => ({ ...d, categoryId: e.target.value || null }))}><option value="">Aucune</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            {!categories.length && <p className="mt-1.5 text-sm text-soft">Créez-en une dans <Link className="link" href="/admin/blog/categories">Catégories</Link>.</p>}</section>
          <Tags all={tags} chosen={draft.tagIds} onChange={(tagIds) => change((d) => ({ ...d, tagIds }))} />
          <section data-invalid={lacking("slug") || undefined}><label className="st-field"><span>Adresse</span><input value={isDraftSlug(text.slug) ? "" : text.slug} placeholder="se remplit avec le titre" maxLength={LIMIT.slug} spellCheck={false} autoCapitalize="off" aria-invalid={!!slugProblem(locale)} onChange={(e) => write({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} onBlur={(e) => write({ slug: slugify(e.target.value) || now.current.saved[locale]! })} /></label>
            {slugProblem(locale) ? <p role="alert" className="mt-1.5 text-sm text-[#ffb3c4]">{slugProblem(locale)}</p> : <p className="mt-1.5 text-sm break-all text-soft">/{locale}/blog/{isDraftSlug(text.slug) ? "…" : text.slug}</p>}
            {status.live.some((l) => l.locale === locale && l.slug !== text.slug) && <p className="mt-1.5 text-sm text-soft">L&apos;ancienne adresse continuera de mener ici.</p>}</section>
          <details><summary>Référencement</summary>
            <p className="mt-2 text-sm text-soft">Facultatif : sans rien ici, Google reçoit le titre et la description de l&apos;article.</p>
            <label className="st-field mt-4"><span>Titre pour Google</span><input value={text.seoTitle} maxLength={LIMIT.seoTitle} placeholder={text.title} onChange={(e) => write({ seoTitle: e.target.value })} /></label><p className="mt-1.5 text-sm text-soft">{text.seoTitle.length} / {LIMIT.seoTitle}, idéalement 60 ou moins</p>
            <label className="st-field mt-4"><span>Description pour Google</span><textarea rows={3} value={text.seoDescription} maxLength={LIMIT.seoDescription} placeholder={text.description} onChange={(e) => write({ seoDescription: e.target.value })} /></label><p className="mt-1.5 text-sm text-soft">{text.seoDescription.length} / {LIMIT.seoDescription}, idéalement 155 ou moins</p>
            <div className="ed-google" aria-label="Aperçu dans Google"><span>{site.replace(/^https?:\/\//, "")} › {locale} › blog</span><strong>{text.seoTitle || text.title || "Titre de l'article"}</strong><p>{(text.seoDescription || text.description || "Description de l'article").slice(0, 160)}</p></div>
          </details>
        </aside>
      </div>

      <MediaPicker open={open === "cover"} onClose={() => setOpen("")} picked={draft.cover?.id} onPick={(cover) => { change((d) => ({ ...d, cover })); setOpen(""); }} />
      <History open={open === "history"} id={article.id} locale={locale} busy={busy} onClose={() => setOpen("")} onRestore={({ media: pictures, ...old }) => start(async () => {
        const n = now.current;
        if (n.edits !== n.stored && !(await save())) { setOpen(""); return; }
        library.add(...pictures);
        if (locale === "en") n.hand = true;
        change((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts[locale]!, ...old } } }));
        setSeed((x) => x + 1); setOpen(""); setView("write");
        if (await save(true)) setDone("Cette version est de retour dans le brouillon.");
      })} />
      <When open={open === "when"} current={online ? status.publishedAt : null} busy={busy} error={problem?.message} onClose={() => setOpen("")} onPublish={publish} />
      <Confirm open={open === "delete"} title="Supprimer cet article ?" action="Supprimer définitivement" danger busy={busy} error={problem?.message} onClose={() => setOpen("")} onConfirm={() => start(async () => { const n = now.current; window.clearTimeout(n.timer); const r = await call(deleteArticle(article.id)); if (!r.ok) return setProblem(r); n.stored = n.edits; shelf.drop(article.id); router.replace("/admin/blog/articles"); })}>
        <p>L&apos;article, son historique et ses statistiques seront effacés. Cette action ne peut pas être annulée.</p>
        {online && <p className="mt-3">Il est en ligne : son adresse ne fonctionnera plus. Pour le garder dans le studio, choisissez plutôt « Retirer du site ».</p>}
      </Confirm>
      <Confirm open={open === "withdraw"} title="Retirer cet article du site ?" action="Retirer du site" busy={busy} error={problem?.message} onClose={() => setOpen("")} onConfirm={() => act(() => withdrawArticle({ id: article.id, to: "draft" }))}><p>Les visiteurs ne pourront plus le lire. Il redeviendra un brouillon.</p></Confirm>
      <Confirm open={open === "discard"} title="Revenir à la version en ligne ?" action="Revenir à cette version" busy={busy} error={problem?.message} onClose={() => setOpen("")} onConfirm={() => act(() => discardChanges(article.id))}><p>Les modifications faites depuis la dernière publication seront retirées du brouillon.</p></Confirm>
      <Confirm open={open === "language"} title={`Supprimer la version ${locale === "fr" ? "française" : "anglaise"} ?`} action="Supprimer cette version" danger busy={busy} error={problem?.message} onClose={() => setOpen("")} onConfirm={() => act(() => removeTranslation({ id: article.id, locale }), () => router.replace(`/admin/blog/articles/${article.id}`, { scroll: false }))}><p>L&apos;autre langue reste en place.{online && " Le site changera à la prochaine mise à jour de l'article."}</p></Confirm>
    </>
  );
}

/** A text area that grows with its text. */
function Grow({ label, value, onChange, className, placeholder, max, invalid }: { label: string; value: string; onChange: (v: string) => void; className: string; placeholder: string; max?: number; invalid?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const fit = () => { if (CSS.supports("field-sizing", "content")) return; const y = window.scrollY; el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; window.scrollTo(0, y); };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return <textarea ref={ref} rows={1} className={`ed-grow ${className}`} aria-label={label} aria-invalid={invalid || undefined} placeholder={placeholder} maxLength={max} value={value} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} onChange={(e) => onChange(e.target.value.replace(/\n+/g, " "))} />;
}

function Alt({ media, onSaved }: { media: MediaItem; onSaved: (alt: string) => void }) {
  const [alt, setAlt] = useState(media.alt), [error, setError] = useState("");
  const keep = async () => { if (alt.trim() === media.alt) return; const r = await call(describeMedia({ id: media.id, alt })); setError(r.ok ? "" : r.message); if (r.ok) onSaved(alt.trim()); };
  return <><label className="st-field mt-3"><span>Description de l&apos;image</span><input value={alt} maxLength={300} placeholder="Ce qu'on y voit" onChange={(e) => setAlt(e.target.value)} onBlur={keep} /></label>{error && <p role="alert" className="mt-1.5 text-sm text-[#ffb3c4]">{error}</p>}</>;
}

const plain = (s: string) => slugify(s);
function Tags({ all, chosen, onChange }: { all: Named[]; chosen: string[]; onChange: (ids: string[]) => void }) {
  const [known, setKnown] = useState(all), [q, setQ] = useState(""), [error, setError] = useState(""), [busy, start] = useTransition();
  const picked = chosen.flatMap((id) => known.find((t) => t.id === id) ?? []);
  const full = chosen.length >= LIMIT.tags;
  const near = q.trim() ? known.filter((t) => !chosen.includes(t.id) && plain(t.name).includes(plain(q))).slice(0, 6) : [];
  const add = () => {
    const name = q.trim();
    if (!name || full) return;
    start(async () => {
      const r = await call(addTag(name));
      if (!r.ok) return setError(r.message);
      setError(""); setQ("");
      setKnown((l) => (l.some((t) => t.id === r.tag.id) ? l : [...l, { id: r.tag.id, name: r.tag.nameFr }]));
      if (!chosen.includes(r.tag.id)) onChange([...chosen, r.tag.id]);
    });
  };
  return (
    <section><label className="st-field"><span>Tags</span><input value={q} disabled={full} maxLength={60} enterKeyHint="done" placeholder={full ? `${LIMIT.tags} tags au maximum` : "Écrire, puis Entrée"} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); if (!busy) add(); } }} /></label>
      {q.trim() && <div className="mt-2 flex flex-wrap gap-2">{near.map((t) => <button key={t.id} type="button" className="chip" onClick={() => { onChange([...chosen, t.id]); setQ(""); }}>{t.name}</button>)}{!known.some((t) => plain(t.name) === plain(q)) && plain(q) && <button type="button" className="chip" disabled={busy} onClick={add}>Créer « {q.trim()} »</button>}</div>}
      {picked.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{picked.map((t) => <li key={t.id} className="chip chip-on">{t.name}<button type="button" aria-label={`Retirer ${t.name}`} onClick={() => onChange(chosen.filter((x) => x !== t.id))}><X size={16} aria-hidden /></button></li>)}</ul>}
      {error && <p role="alert" className="mt-1.5 text-sm text-[#ffb3c4]">{error}</p>}
    </section>
  );
}

function When({ open, current, busy, error, onClose, onPublish }: { open: boolean; current: string | null; busy: boolean; error?: string; onClose: () => void; onPublish: (at: string | null) => void }) {
  return <Dialog open={open} onClose={onClose} title={current ? "Changer la date" : "Publier cet article"}><WhenForm {...{ current, busy, error, onClose, onPublish }} /></Dialog>;
}
function WhenForm({ current, busy, error, onClose, onPublish }: { current: string | null; busy: boolean; error?: string; onClose: () => void; onPublish: (at: string | null) => void }) {
  const [later, setLater] = useState(!!current);
  const [at, setAt] = useState(() => toField(current ?? new Date(Date.now() + 86_400_000)));
  const date = fromField(at);
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!later) onPublish(current ? new Date().toISOString() : null); else if (date) onPublish(date.toISOString()); }}>
      <label className="pick"><input type="radio" name="when" checked={!later} onChange={() => setLater(false)} /><span>Maintenant</span></label>
      <label className="pick"><input type="radio" name="when" checked={later} onChange={() => setLater(true)} /><span>À une date précise</span></label>
      {later && <label className="st-field"><span>Date et heure du Bénin</span><input type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} /></label>}
      {current && <p className="text-soft">Les modifications en cours seront mises en ligne avec cette date.</p>}
      {error && <p role="alert" className="notice">{error}</p>}
      <div className="mt-2 flex justify-end gap-3"><button type="button" className="sbtn" onClick={onClose}>Annuler</button><button type="submit" disabled={busy || (later && !date)} className="sbtn sbtn-main">{busy ? "Un instant…" : later && date && date > new Date() ? "Programmer" : current ? "Enregistrer la date" : "Publier"}</button></div>
    </form>
  );
}
