"use client";
import { ImagePlus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { deleteMedia, describeMedia } from "@/lib/blog/actions";
import type { MediaItem } from "@/lib/blog/queries";
import { showDay } from "@/lib/when";
import { Confirm, Dialog } from "./Dialog";
import { ACCEPT, upload } from "./upload";

type Page = { rows: MediaItem[]; total: number; page: number; pages: number };
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo` : `${Math.max(1, Math.round(b / 1000))} Ko`);

function useLibrary(first?: Page) {
  const [data, setData] = useState<Page | undefined>(first);
  const [q, setQ] = useState("");
  const [sending, setSending] = useState<{ name: string; share: number; error?: string }[]>([]);
  const [error, setError] = useState("");
  const turn = useRef(0);
  const load = useCallback(async (search: string, page: number) => {
    const mine = ++turn.current;
    try {
      const r = await fetch(`/api/admin/media?${new URLSearchParams({ q: search, page: String(page) })}`);
      const d = await r.json() as Page & { ok: boolean; message?: string };
      if (mine !== turn.current) return; // a later search has already answered
      if (!d.ok) return setError(d.message ?? "");
      setError("");
      setData((old) => (page > 1 && old ? { ...d, rows: [...old.rows, ...d.rows.filter((x) => !old.rows.some((o) => o.id === x.id))] } : d));
    } catch { if (mine === turn.current) setError("Les images n'ont pas pu être chargées. Vérifiez votre connexion."); }
  }, []);
  const add = async (files: Iterable<File>) => {
    const done: MediaItem[] = [];
    for (const file of files) { // one at a time: an ordinary connection stays usable
      const set = (change: { share?: number; error?: string }) => setSending((l) => l.map((x) => (x.name === file.name ? { ...x, ...change } : x)));
      setSending((l) => [...l.filter((x) => x.name !== file.name), { name: file.name, share: 0 }]);
      try {
        const item = await upload(file, (share) => set({ share }));
        done.push(item);
        setData((d) => d && { ...d, total: d.total + (d.rows.some((x) => x.id === item.id) ? 0 : 1), rows: [item, ...d.rows.filter((x) => x.id !== item.id)] });
        setSending((l) => l.filter((x) => x.name !== file.name));
      } catch (e) { set({ error: (e as Error).message }); }
    }
    return done;
  };
  return { data, setData, q, setQ, sending, clear: () => setSending((l) => l.filter((x) => !x.error)), error, load, add };
}

function Library({ lib, onPick, picked }: { lib: ReturnType<typeof useLibrary>; onPick: (m: MediaItem) => void; picked?: string }) {
  const [over, setOver] = useState(false);
  const timer = useRef(0);
  const { data, q, setQ, load, add, sending, error } = lib;
  return (
    <div data-over={over || undefined} className="library"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); void add([...e.dataTransfer.files]); }}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="sbtn sbtn-main cursor-pointer"><ImagePlus size={18} aria-hidden />Importer des images<input type="file" accept={ACCEPT} multiple className="sr-only" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void add(files); }} /></label>
        <label className="search"><Search size={18} aria-hidden /><input type="search" value={q} placeholder="Rechercher une image" aria-label="Rechercher une image" onChange={(e) => { const v = e.target.value; setQ(v); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => void load(v.trim(), 1), 300); }} /></label>
        <span className="text-sm text-soft">JPEG, PNG, WebP, AVIF ou GIF. Vous pouvez aussi les déposer ici.</span>
      </div>
      <div aria-live="polite">{sending.map((s) => <div key={s.name} className="sending"><span className="truncate">{s.name}</span>{s.error ? <span className="text-[#ffb3c4]">{s.error} <button type="button" className="link" onClick={lib.clear}>Fermer</button></span> : <><progress value={s.share} aria-label={`Envoi de ${s.name}`} /><span>{s.share < 1 ? `${Math.round(s.share * 100)} %` : "Préparation…"}</span></>}</div>)}</div>
      {error && <p role="alert" className="notice mt-4">{error}</p>}
      {data && !data.rows.length && <p className="mt-10 text-soft">{q ? "Aucune image ne correspond." : "Aucune image pour l'instant. Importez la première."}</p>}
      <ul className="pics">{data?.rows.map((m) => (
        <li key={m.id}><button type="button" onClick={() => onPick(m)} aria-pressed={picked === m.id} title={m.name}>
          <img src={m.thumb} alt={m.alt || m.name} loading="lazy" /></button></li>
      ))}</ul>
      {data && data.page < data.pages && <button type="button" className="sbtn mt-5" onClick={() => void load(q.trim(), data.page + 1)}>Afficher plus d&apos;images</button>}
    </div>
  );
}

/** Chooses an image already imported, or imports it on the spot. */
export function MediaPicker({ open, onClose, onPick, picked }: { open: boolean; onClose: () => void; onPick: (m: MediaItem) => void; picked?: string }) {
  const lib = useLibrary();
  const { load } = lib;
  useEffect(() => { if (open) void load("", 1); }, [open, load]);
  return <Dialog open={open} onClose={onClose} title="Choisir une image" wide><Library lib={lib} onPick={onPick} picked={picked} /></Dialog>;
}

export function MediaPage({ first, notice }: { first: Page; notice?: string }) {
  const lib = useLibrary(first);
  const [item, setItem] = useState<MediaItem>();
  const [alt, setAlt] = useState("");
  const [state, setState] = useState<{ error?: string; ask?: boolean }>({});
  const [busy, start] = useTransition();
  const close = () => { setItem(undefined); setState({}); };
  return (
    <>
      {notice && <p className="notice info mb-6">{notice}</p>}
      <Library lib={lib} onPick={(m) => { setItem(m); setAlt(m.alt); setState({}); }} />
      <Dialog open={!!item && !state.ask} onClose={close} title="Image" wide>
        {item && <form className="grid gap-6 md:grid-cols-[1.4fr_1fr]" onSubmit={(e) => { e.preventDefault(); start(async () => {
          const r = await describeMedia({ id: item.id, alt }).catch(() => null);
          if (!r?.ok) return setState({ error: r?.message ?? "Pas de réponse. Vérifiez votre connexion." });
          lib.setData((d) => d && { ...d, rows: d.rows.map((x) => (x.id === item.id ? { ...x, alt: alt.trim() } : x)) });
          close();
        }); }}>
          <img src={item.url} alt={item.alt} className="max-h-[56dvh] w-full rounded bg-(--field) object-contain" />
          <div className="grid content-start gap-4">
            <p className="text-soft"><span className="break-all text-ink">{item.name || "Sans nom"}</span><br />{item.width} × {item.height} pixels, {size(item.bytes)}<br />Importée le {showDay(item.createdAt)}</p>
            <label className="st-field"><span>Description de l&apos;image</span><textarea rows={3} maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} /></label>
            <p className="text-sm text-soft">Lue à voix haute aux personnes qui ne voient pas l&apos;image, et utilisée par les moteurs de recherche.</p>
            {state.error && <p role="alert" className="notice">{state.error}</p>}
            <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy} className="sbtn sbtn-main">Enregistrer</button><button type="button" className="sbtn" onClick={() => setState({ ask: true })}><Trash2 size={17} aria-hidden />Supprimer</button></div>
          </div>
        </form>}
      </Dialog>
      <Confirm open={!!state.ask} title="Supprimer cette image ?" action="Supprimer" danger busy={busy} error={state.error} onClose={() => setState({})} onConfirm={() => start(async () => {
        const r = await deleteMedia(item!.id).catch(() => null);
        if (!r?.ok) return setState({ ask: true, error: r?.message ?? "Pas de réponse. Vérifiez votre connexion." });
        lib.setData((d) => d && { ...d, total: d.total - 1, rows: d.rows.filter((x) => x.id !== item!.id) });
        close();
      })}><p>Le fichier sera effacé. Une image utilisée dans un article ne peut pas être supprimée.</p></Confirm>
    </>
  );
}
