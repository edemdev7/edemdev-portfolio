"use client";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Doc } from "@/db/schema";
import { cleanDoc, same } from "@/lib/blog/format";
import type { MediaItem } from "@/lib/blog/queries";
import { MediaPicker } from "../Media";
import { upload } from "../upload";
import { Dialog } from "../Dialog";
import { extensions, tidyPaste } from "./extensions";
import { LibraryContext, type LibraryStore } from "./library";
import { LinkForm, Toolbar } from "./Toolbar";

type Props = { locale: "fr" | "en"; content: Doc; library: LibraryStore; invalid?: boolean; onChange: (doc: Doc) => void };

const isPicture = (f: File) => f.type.startsWith("image/");

export default function RichEditor({ locale, content, library, invalid, onChange }: Props) {
  const last = useRef(content), change = useRef(onChange), here = useRef<Editor | null>(null);
  const [picking, setPicking] = useState(false), [linking, setLinking] = useState(false), [note, setNote] = useState(""), [broken, setBroken] = useState(false);
  useEffect(() => { change.current = onChange; });

  /** The image takes its place at once and fills when the file has arrived: writing goes on meanwhile. */
  const send = async (files: File[], at?: number) => {
    const e = here.current;
    if (!e) return;
    for (const file of files) {
      const key = crypto.randomUUID(), preview = URL.createObjectURL(file);
      library.progress(key, { preview, share: 0 });
      e.chain().focus().insertContentAt(at ?? e.state.selection.to, { type: "image", attrs: { sending: key } }).run();
      const settle = (attrs: object | null) => {
        const { state, view } = e;
        state.doc.descendants((n, pos) => {
          if (n.type.name !== "image" || n.attrs.sending !== key) return true;
          view.dispatch((attrs ? state.tr.setNodeMarkup(pos, undefined, { ...n.attrs, sending: null, ...attrs }) : state.tr.delete(pos, pos + n.nodeSize)).setMeta("addToHistory", false));
          return false;
        });
        library.progress(key, null); URL.revokeObjectURL(preview);
      };
      try { const m = await upload(file, (share) => library.progress(key, { preview, share })); if (e.isDestroyed) return; library.add(m); settle({ media: m.id }); }
      catch (error) { if (e.isDestroyed) return; settle(null); setNote(`${file.name || "Image"} : ${(error as Error).message}`); }
    }
  };
  const sendNow = useRef(send);
  useEffect(() => { sendNow.current = send; });

  const editor = useEditor({
    extensions: useMemo(() => extensions(locale === "fr" ? "Commencez à écrire…" : "Start writing…"), [locale]),
    content: { type: "doc", content: content.content?.length ? content.content as object[] : [{ type: "paragraph" }] },
    immediatelyRender: false, shouldRerenderOnTransaction: false, enableContentCheck: true,
    onContentError: () => setBroken(true),
    onCreate: ({ editor: e }) => { here.current = e; },
    onUpdate: ({ editor: e }) => {
      const doc = cleanDoc(e.getJSON());
      if (!doc) return setNote("Cette dernière modification ne peut pas être enregistrée. Annulez-la avec Ctrl+Z.");
      if (!same(doc, last.current)) { last.current = doc; change.current(doc); }
    },
    editorProps: {
      attributes: { class: "art ed-text", role: "textbox", "aria-multiline": "true", "aria-label": "Contenu", lang: locale, spellcheck: "true" },
      transformPastedHTML: (html) => {
        const out = tidyPaste(html), pictures = (out.match(/<img\b/gi) ?? []).length;
        if (pictures) setTimeout(() => setNote(`${pictures > 1 ? `${pictures} images du texte collé n'ont pas été reprises` : "L'image du texte collé n'a pas été reprise"} : importez-${pictures > 1 ? "les" : "la"} avec le bouton Image.`));
        return out;
      },
      handlePaste: (_, event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter(isPicture);
        // A copied picture often comes with an <img> tag as well. Text copied from Word also comes with a picture of itself.
        const words = event.clipboardData?.getData("text/plain").trim();
        if (!files.length || words) return false;
        void sendNow.current(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = [...(event.dataTransfer?.files ?? [])].filter(isPicture);
        if (moved || !files.length) return false;
        event.preventDefault();
        void sendNow.current(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
      handleKeyDown: (_, event) => { if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "k") { event.preventDefault(); setLinking(true); return true; } return false; },

    },
  }, [locale]);

  if (broken) return <p role="alert" className="notice">Ce contenu n&apos;a pas pu être ouvert dans l&apos;éditeur. Rien n&apos;a été modifié : rechargez la page, ou reprenez une version de l&apos;historique.</p>;
  if (!editor) return <p className="text-soft" role="status">Ouverture de l&apos;éditeur…</p>;
  const insert = (m: MediaItem) => { library.add(m); setPicking(false); editor.chain().focus().insertContent({ type: "image", attrs: { media: m.id } }).run(); };
  return (
    <LibraryContext value={library}>
      <Toolbar editor={editor} onImage={() => setPicking(true)} />
      {note && <p className="notice info mt-3 flex items-start justify-between gap-4" role="status">{note}<button type="button" className="link" onClick={() => setNote("")}>Fermer</button></p>}
      <div className="art-box ed-body" data-invalid={invalid || undefined}><EditorContent editor={editor} /></div>
      <MediaPicker open={picking} onClose={() => setPicking(false)} onPick={insert} />
      <Dialog open={linking} onClose={() => setLinking(false)} title="Lien"><LinkForm editor={editor} href={String(editor.getAttributes("link").href ?? "")} close={() => setLinking(false)} /></Dialog>
    </LibraryContext>
  );
}
