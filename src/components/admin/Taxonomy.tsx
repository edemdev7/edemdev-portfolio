"use client";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { addTag, deleteCategory, deleteTag, orderCategories, saveCategory, saveTag } from "@/lib/blog/actions";
import type { CategoryItem, TagItem } from "@/lib/blog/queries";
import type { Result } from "@/lib/blog/rules";
import { Confirm, Dialog } from "./Dialog";

type Edit = { kind: "category" | "tag"; id?: string; nameFr: string; nameEn: string; slug?: string };
const used = (n: number) => (n ? `${n} ${n > 1 ? "articles" : "article"}` : "Aucun article");

export function Taxonomy({ categories, tags, translator }: { categories: CategoryItem[]; tags: TagItem[]; translator: boolean }) {
  const [edit, setEdit] = useState<Edit>();
  const [remove, setRemove] = useState<{ kind: "category" | "tag"; id: string; name: string; n: number }>();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const run = (work: () => Promise<Result<object>>) => start(async () => {
    const r = await work().catch(() => null);
    if (!r?.ok) return setError(r?.message ?? "Pas de réponse. Vérifiez votre connexion.");
    setError(""); setEdit(undefined); setRemove(undefined);
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "").trim();
    run(() => (edit!.kind === "category" ? saveCategory({ id: edit!.id, nameFr: v("fr"), nameEn: v("en"), ...(v("slug") ? { slug: v("slug") } : {}) }) : edit!.id ? saveTag({ id: edit!.id, nameFr: v("fr"), nameEn: v("en") }) : addTag(v("fr"))));
  };
  const move = (i: number, by: number) => { const ids = categories.map((c) => c.id); [ids[i], ids[i + by]] = [ids[i + by]!, ids[i]!]; run(() => orderCategories(ids)); };
  const open = (e: Edit) => { setError(""); setEdit(e); };

  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
      <section><div className="flex items-center justify-between gap-4"><h2>Catégories</h2><button type="button" className="sbtn" onClick={() => open({ kind: "category", nameFr: "", nameEn: "" })}>Ajouter</button></div>
        <p className="mt-2 text-soft">Chaque article en a une. Les visiteurs les verront dans cet ordre.</p>
        {!categories.length && <p className="mt-6 text-soft">Aucune catégorie. Il en faut au moins une pour publier.</p>}
        <ul className="terms" data-busy={busy || undefined}>{categories.map((c, i) => (
          <li key={c.id}><span className="min-w-0"><span className="block font-semibold">{c.nameFr}</span><span className="block text-sm text-soft">{c.nameEn ? `${c.nameEn}, ${used(c.n).toLowerCase()}` : used(c.n)}</span></span>
            <span className="flex">
              <button type="button" className="icon-btn" disabled={!i} aria-label={`Monter ${c.nameFr}`} onClick={() => move(i, -1)}><ArrowUp size={18} aria-hidden /></button>
              <button type="button" className="icon-btn" disabled={i === categories.length - 1} aria-label={`Descendre ${c.nameFr}`} onClick={() => move(i, 1)}><ArrowDown size={18} aria-hidden /></button>
              <button type="button" className="icon-btn" aria-label={`Modifier ${c.nameFr}`} onClick={() => open({ kind: "category", ...c })}><Pencil size={17} aria-hidden /></button>
              <button type="button" className="icon-btn" aria-label={`Supprimer ${c.nameFr}`} onClick={() => { setError(""); setRemove({ kind: "category", id: c.id, name: c.nameFr, n: c.n }); }}><Trash2 size={17} aria-hidden /></button>
            </span></li>))}</ul></section>
      <section><div className="flex items-center justify-between gap-4"><h2>Tags</h2><button type="button" className="sbtn" onClick={() => open({ kind: "tag", nameFr: "", nameEn: "" })}>Ajouter</button></div>
        <p className="mt-2 text-soft">Facultatifs. Vous pouvez aussi les créer en écrivant un article.</p>
        {!tags.length && <p className="mt-6 text-soft">Aucun tag pour l&apos;instant.</p>}
        <ul className="terms" data-busy={busy || undefined}>{tags.map((t) => (
          <li key={t.id}><span className="min-w-0"><span className="block font-semibold">{t.nameFr}</span><span className="block text-sm text-soft">{t.nameEn ? `${t.nameEn}, ` : ""}{t.nameEn ? used(t.n).toLowerCase() : used(t.n)}</span></span>
            <span className="flex">
              <button type="button" className="icon-btn" aria-label={`Modifier ${t.nameFr}`} onClick={() => open({ kind: "tag", id: t.id, nameFr: t.nameFr, nameEn: t.nameEn ?? "" })}><Pencil size={17} aria-hidden /></button>
              <button type="button" className="icon-btn" aria-label={`Supprimer ${t.nameFr}`} onClick={() => { setError(""); setRemove({ kind: "tag", id: t.id, name: t.nameFr, n: t.n }); }}><Trash2 size={17} aria-hidden /></button>
            </span></li>))}</ul></section>

      <Dialog open={!!edit} onClose={() => setEdit(undefined)} title={`${edit?.id ? "Modifier" : "Ajouter"} ${edit?.kind === "category" ? "une catégorie" : "un tag"}`}>
        {edit && <form onSubmit={submit} className="grid gap-4">
          <label className="st-field"><span>Nom en français</span><input name="fr" defaultValue={edit.nameFr} required maxLength={60} autoFocus /></label>
          {(edit.kind === "category" || edit.id) && <label className="st-field"><span>Nom en anglais{(translator || edit.kind === "tag") && ", facultatif"}</span><input name="en" defaultValue={edit.nameEn} required={!translator && edit.kind === "category"} maxLength={60} placeholder={translator ? "se traduit tout seul" : undefined} /></label>}
          {edit.kind === "category" && edit.id && <label className="st-field"><span>Adresse</span><input name="slug" defaultValue={edit.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lettres sans accent, chiffres et tirets" required maxLength={90} /></label>}
          {error && <p role="alert" className="notice">{error}</p>}
          <div className="flex justify-end gap-3"><button type="button" className="sbtn" onClick={() => setEdit(undefined)}>Annuler</button><button type="submit" disabled={busy} className="sbtn sbtn-main">Enregistrer</button></div>
        </form>}
      </Dialog>
      <Confirm open={!!remove} title={`Supprimer « ${remove?.name} » ?`} action="Supprimer" danger busy={busy} error={error} onClose={() => setRemove(undefined)} onConfirm={() => run(() => (remove!.kind === "category" ? deleteCategory(remove!.id) : deleteTag(remove!.id)))}>
        <p>{remove?.n ? `${used(remove.n)} ${remove.n > 1 ? "n'auront" : "n'aura"} plus ${remove.kind === "category" ? "cette catégorie" : "ce tag"}. ${remove.n > 1 ? "Les articles restent" : "L'article reste"} en place.` : "Aucun article ne l'utilise."}</p>
      </Confirm>
    </div>
  );
}
