"use client";
import { useEffect, useState } from "react";
import { listRevisions, readRevision, type RevisionFull, type RevisionItem } from "@/lib/blog/actions";
import { showTime } from "@/lib/when";
import { ArticleBody } from "../blog/ArticleBody";
import { Dialog } from "./Dialog";

const WHY: Record<string, string> = { publish: "Publication", auto: "Enregistrement automatique", replaced: "Version remplacée" };
const LOST = "Pas de réponse. Vérifiez votre connexion.";

export function History({ open, id, locale, busy, onClose, onRestore }: { open: boolean; id: string; locale: "fr" | "en"; busy: boolean; onClose: () => void; onRestore: (r: RevisionFull) => void }) {
  return <Dialog open={open} onClose={onClose} title="Historique" wide><List {...{ id, locale, busy, onRestore }} /></Dialog>;
}

function List({ id, locale, busy, onRestore }: { id: string; locale: "fr" | "en"; busy: boolean; onRestore: (r: RevisionFull) => void }) {
  const [list, setList] = useState<RevisionItem[]>(), [at, setAt] = useState<string>(), [shown, setShown] = useState<RevisionFull>(), [error, setError] = useState("");
  useEffect(() => {
    let here = true;
    void listRevisions({ id, locale }).catch(() => null).then((r) => { if (!here) return; if (r?.ok) setList(r.revisions); else setError(r?.message ?? LOST); });
    return () => { here = false; };
  }, [id, locale]);
  const see = async (r: RevisionItem) => {
    setAt(r.id); setShown(undefined); setError("");
    const full = await readRevision(r.id).catch(() => null);
    if (full?.ok) setShown(full.revision); else setError(full?.message ?? LOST);
  };
  return (
    <div className="hist">
      <div>
        {!list && !error && <p className="text-soft" role="status">Chargement…</p>}
        {list && !list.length && <p className="text-soft">Aucune version pour l&apos;instant. La première arrive avec le prochain enregistrement.</p>}
        <ul>{list?.map((r) => <li key={r.id}><button type="button" aria-pressed={at === r.id} onClick={() => void see(r)}><span>{showTime(r.at)}</span><span>{WHY[r.reason] ?? "Version"}</span></button></li>)}</ul>
      </div>
      <div className="min-w-0">
        {error && <p role="alert" className="notice">{error}</p>}
        {!shown && !error && !!list?.length && <p className="text-soft">{at ? "Chargement…" : "Choisissez une version pour la relire."}</p>}
        {shown && <>
          <button type="button" className="sbtn sbtn-main" disabled={busy} onClick={() => onRestore(shown)}>Reprendre cette version</button>
          <p className="mt-2 text-sm text-soft">Le texte actuel ira lui aussi dans l&apos;historique. Le site ne change pas avant la prochaine publication.</p>
          <div className="hist-view art-box"><p className="ed-title">{shown.title || "Sans titre"}</p>{shown.subtitle && <p className="ed-sub">{shown.subtitle}</p>}<div className="mt-6"><ArticleBody doc={shown.content} media={shown.media} locale={locale} /></div></div>
        </>}
      </div>
    </div>
  );
}
