"use client";
import { useEditorState, type Editor } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, Baseline, Bold, ChevronDown, Code, Highlighter, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Plus, Quote, Redo2, RemoveFormatting, Smile, SquareCode, Strikethrough, Subscript, Superscript, Table, TextInitial, Underline, Undo2, Video } from "lucide-react";
import { useState, type ReactNode } from "react";
import { COLORS, FONTS, linkFrom, MARKERS, SIZES, videoFrom } from "@/lib/blog/format";
import { EMOJIS } from "./emojis";
import { Pop } from "./Pop";

const KINDS = { p: "Paragraphe", 1: "Titre 1", 2: "Titre 2", 3: "Titre 3", 4: "Titre 4" } as const;
const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const keys = (k: string) => (mac ? k.replace("Ctrl", "⌘").replace("Maj", "⇧").replace("Alt", "⌥") : k);

export function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const s = useEditorState({ editor, selector: ({ editor: e }) => {
    const style = e.getAttributes("textStyle") as { font?: string; size?: string; color?: string };
    return {
      undo: e.can().undo(), redo: e.can().redo(), kind: e.isActive("codeBlock") ? "Code" : KINDS[([1, 2, 3, 4] as const).find((l) => e.isActive("heading", { level: l })) ?? "p"],
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"), code: e.isActive("code"), sup: e.isActive("superscript"), sub: e.isActive("subscript"),
      font: style.font ?? "", size: style.size ?? "", color: style.color ?? "", tone: e.isActive("highlight") ? String(e.getAttributes("highlight").tone) : "", link: String(e.getAttributes("link").href ?? ""),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"), table: e.isActive("table"), block: e.isActive("codeBlock"),
      align: e.isActive({ textAlign: "center" }) ? "center" : e.isActive({ textAlign: "right" }) ? "right" : "left",
    };
  } });
  const go = () => editor.chain().focus();
  const B = ({ on, label, k, run, off, children }: { on?: boolean; label: string; k?: string; run: () => void; off?: boolean; children: ReactNode }) => (
    <button type="button" className="tb" aria-label={label} title={k ? `${label} (${keys(k)})` : label} aria-pressed={on} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={run}>{children}</button>
  );
  const look = (part: Record<string, string | null>) => go().setMark("textStyle", part).removeEmptyTextStyle().run();

  return (
    <div className="tools" role="toolbar" aria-label="Mise en forme">
      <div className="tools-in">
        {B({ label: "Annuler", k: "Ctrl+Z", off: !s.undo, run: () => go().undo().run(), children: <Undo2 size={18} aria-hidden /> })}
        {B({ label: "Rétablir", k: "Ctrl+Maj+Z", off: !s.redo, run: () => go().redo().run(), children: <Redo2 size={18} aria-hidden /> })}
        <i />
        <Pop label="Style du bloc" text={s.kind} icon={null}>{(close) => <div className="pop-list">{Object.entries(KINDS).map(([k, name]) => <button key={k} type="button" aria-pressed={s.kind === name} data-kind={k} onClick={() => { if (k === "p") go().setParagraph().run(); else go().setHeading({ level: Number(k) as 1 }).run(); close(); }}>{name}</button>)}</div>}</Pop>
        <i />
        {B({ on: s.bold, label: "Gras", k: "Ctrl+B", off: s.block, run: () => go().toggleBold().run(), children: <Bold size={18} aria-hidden /> })}
        {B({ on: s.italic, label: "Italique", k: "Ctrl+I", off: s.block, run: () => go().toggleItalic().run(), children: <Italic size={18} aria-hidden /> })}
        {B({ on: s.underline, label: "Souligné", k: "Ctrl+U", off: s.block, run: () => go().toggleUnderline().run(), children: <Underline size={18} aria-hidden /> })}
        {B({ on: s.strike, label: "Barré", k: "Ctrl+Maj+S", off: s.block, run: () => go().toggleStrike().run(), children: <Strikethrough size={18} aria-hidden /> })}
        <Pop label="Police, taille et autres styles" active={!!(s.font || s.size || s.sup || s.sub || s.code)} icon={<><TextInitial size={18} aria-hidden /><ChevronDown size={13} aria-hidden /></>}>{() => (
          <div className="pop-form art">
            <div role="group" aria-label="Police"><p>Police</p><div className="pop-row">{[["", "Texte"], ...Object.entries(FONTS)].map(([k, name]) => <button key={k} type="button" aria-pressed={s.font === k} onClick={() => look({ font: k || null })}><span data-font={k || undefined}>{name}</span></button>)}</div></div>
            <div role="group" aria-label="Taille"><p>Taille</p><div className="pop-row">{[["petit", SIZES.petit], ["", "Normal"], ["grand", SIZES.grand], ["geant", SIZES.geant]].map(([k, name]) => <button key={k} type="button" aria-pressed={s.size === k} onClick={() => look({ size: k || null })}>{name}</button>)}</div></div>
            <div role="group" aria-label="Autres styles"><p>Autres styles</p><div className="pop-row">
              <button type="button" aria-pressed={s.sup} onClick={() => go().unsetSubscript().toggleSuperscript().run()}><Superscript size={18} aria-hidden />Exposant</button>
              <button type="button" aria-pressed={s.sub} onClick={() => go().unsetSuperscript().toggleSubscript().run()}><Subscript size={18} aria-hidden />Indice</button>
              <button type="button" aria-pressed={s.code} onClick={() => go().toggleCode().run()}><Code size={18} aria-hidden />Code dans le texte</button>
            </div></div>
          </div>
        )}</Pop>
        <Pop label="Couleur du texte" active={!!s.color} icon={<span data-color={s.color || undefined} className="inline-flex"><Baseline size={18} aria-hidden /></span>}>{(close) => <Swatches kind="color" list={COLORS} value={s.color} none="Couleur normale" onPick={(c) => { look({ color: c }); close(); }} />}</Pop>
        <Pop label="Surlignage" active={!!s.tone} icon={<Highlighter size={18} aria-hidden />}>{(close) => <Swatches kind="tone" list={MARKERS} value={s.tone} none="Sans surlignage" onPick={(tone) => { if (tone) go().setMark("highlight", { tone }).run(); else go().unsetHighlight().run(); close(); }} />}</Pop>
        <Pop label={`Lien (${keys("Ctrl+K")})`} active={!!s.link} icon={<Link2 size={18} aria-hidden />}>{(close) => <LinkForm editor={editor} href={s.link} close={close} />}</Pop>
        {B({ label: "Effacer la mise en forme", run: () => go().unsetAllMarks().run(), children: <RemoveFormatting size={18} aria-hidden /> })}
        <i />
        {B({ on: s.bullet, label: "Liste à puces", k: "Ctrl+Maj+8", run: () => go().toggleBulletList().run(), children: <List size={18} aria-hidden /> })}
        {B({ on: s.ordered, label: "Liste numérotée", k: "Ctrl+Maj+7", run: () => go().toggleOrderedList().run(), children: <ListOrdered size={18} aria-hidden /> })}
        {B({ on: s.quote, label: "Citation", k: "Ctrl+Maj+B", run: () => go().toggleBlockquote().run(), children: <Quote size={18} aria-hidden /> })}
        <Pop label="Alignement du texte" active={s.align !== "left"} icon={s.align === "center" ? <AlignCenter size={18} aria-hidden /> : s.align === "right" ? <AlignRight size={18} aria-hidden /> : <AlignLeft size={18} aria-hidden />}>{(close) => <div className="pop-list">{([["left", "À gauche", AlignLeft], ["center", "Au centre", AlignCenter], ["right", "À droite", AlignRight]] as const).map(([k, name, Icon]) => <button key={k} type="button" aria-pressed={s.align === k} onClick={() => { if (k === "left") go().unsetTextAlign().run(); else go().setTextAlign(k).run(); close(); }}><Icon size={18} aria-hidden />{name}</button>)}</div>}</Pop>
        <i />
        {B({ label: "Image", run: onImage, children: <ImagePlus size={18} aria-hidden /> })}
        <Pop label="Emoji" wide icon={<Smile size={18} aria-hidden />}>{() => <Emojis onPick={(e) => go().insertContent(e).run()} />}</Pop>
        <Pop label="Insérer" text="Insérer" icon={<Plus size={18} aria-hidden />}>{(close) => <Insert editor={editor} onImage={onImage} close={close} />}</Pop>
      </div>
      {s.table && <TableTools editor={editor} />}
    </div>
  );
}

function Swatches({ kind, list, value, none, onPick }: { kind: "color" | "tone"; list: Record<string, string>; value: string; none: string; onPick: (v: string | null) => void }) {
  return <div className="pop-list">{Object.entries(list).map(([k, name]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}><span className="swatch" {...{ [`data-${kind}`]: k }} />{name}</button>)}<button type="button" aria-pressed={!value} onClick={() => onPick(null)}><span className="swatch swatch-none" />{none}</button></div>;
}

export function LinkForm({ editor, href, close }: { editor: Editor; href: string; close: () => void }) {
  const [value, setValue] = useState(href.replace(/^mailto:/, "")), [error, setError] = useState("");
  const { empty } = editor.state.selection;
  return (
    <form className="pop-form" onSubmit={(e) => {
      e.preventDefault(); e.stopPropagation();
      const to = linkFrom(value);
      if (!to) return setError("Cette adresse n'est pas valide. Exemple : https://exemple.com");
      if (empty && !href) editor.chain().focus().insertContent({ type: "text", text: value.trim(), marks: [{ type: "link", attrs: { href: to } }] }).run();
      else editor.chain().focus().extendMarkRange("link").setLink({ href: to }).run();
      close();
    }}>
      <label className="st-field"><span>Adresse du lien</span><input autoFocus value={value} inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://…" onChange={(e) => { setValue(e.target.value); setError(""); }} /></label>
      {error && <p role="alert" className="notice">{error}</p>}
      <div className="flex flex-wrap gap-2"><button type="submit" className="sbtn sbtn-main">{href ? "Modifier" : "Ajouter le lien"}</button>{href && <><button type="button" className="sbtn" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); close(); }}>Retirer</button><a className="sbtn" href={href} target="_blank" rel="noreferrer">Ouvrir</a></>}</div>
    </form>
  );
}

function Insert({ editor, onImage, close }: { editor: Editor; onImage: () => void; close: () => void }) {
  const [video, setVideo] = useState<string | null>(null), [error, setError] = useState("");
  const add = (run: () => void) => () => { run(); close(); };
  /** Selected text and an empty line become the block. In the middle of a sentence, the block comes below it. */
  const code = (language: string) => add(() => {
    const { empty, $from } = editor.state.selection;
    if (!empty || !$from.parent.isTextblock || !$from.parent.content.size) { editor.chain().focus().setCodeBlock({ language }).run(); return; }
    const below = $from.after();
    editor.chain().focus().insertContentAt(below, { type: "codeBlock", attrs: { language } }).setTextSelection(below + 1).run();
  });
  const last = () => { try { return localStorage.getItem("studio:langage") || "typescript"; } catch { return "typescript"; } };
  if (video !== null) return (
    <form className="pop-form" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); const v = videoFrom(video); if (!v) return setError("Collez l'adresse d'une vidéo YouTube, Vimeo ou Dailymotion."); editor.chain().focus().insertContent({ type: "video", attrs: v }).run(); close(); }}>
      <label className="st-field"><span>Adresse de la vidéo</span><input autoFocus value={video} inputMode="url" placeholder="https://youtu.be/…" onChange={(e) => { setVideo(e.target.value); setError(""); }} /></label>
      <p className="text-sm text-soft">YouTube, Vimeo ou Dailymotion.</p>
      {error && <p role="alert" className="notice">{error}</p>}
      <button type="submit" className="sbtn sbtn-main">Insérer la vidéo</button>
    </form>
  );
  return (
    <div className="pop-list">
      <button type="button" onClick={add(onImage)}><ImagePlus size={18} aria-hidden />Image</button>
      <button type="button" onClick={() => setVideo("")}><Video size={18} aria-hidden />Vidéo</button>
      <button type="button" onClick={add(() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}><Table size={18} aria-hidden />Tableau</button>
      <button type="button" onClick={code(last())}><SquareCode size={18} aria-hidden />Bloc de code</button>
      <button type="button" onClick={code("plaintext")}><TextInitial size={18} aria-hidden />Texte préformaté</button>
      <button type="button" onClick={add(() => editor.chain().focus().setHorizontalRule().run())}><Minus size={18} aria-hidden />Séparateur</button>
    </div>
  );
}

function TableTools({ editor }: { editor: Editor }) {
  const go = () => editor.chain().focus();
  const list: [string, () => void][] = [
    ["Ligne au-dessus", () => go().addRowBefore().run()], ["Ligne en dessous", () => go().addRowAfter().run()], ["Supprimer la ligne", () => go().deleteRow().run()],
    ["Colonne à gauche", () => go().addColumnBefore().run()], ["Colonne à droite", () => go().addColumnAfter().run()], ["Supprimer la colonne", () => go().deleteColumn().run()],
    ["Fusionner ou séparer", () => go().mergeOrSplit().run()], ["Ligne d'en-tête", () => go().toggleHeaderRow().run()], ["Supprimer le tableau", () => go().deleteTable().run()],
  ];
  return <div className="tools-table" role="group" aria-label="Tableau">{list.map(([name, run]) => <button key={name} type="button" onMouseDown={(e) => e.preventDefault()} onClick={run}>{name}</button>)}</div>;
}

const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function Emojis({ onPick }: { onPick: (e: string) => void }) {
  const [q, setQ] = useState("");
  const found = EMOJIS.filter(([, name]) => bare(name).includes(bare(q.trim())));
  return (
    <div className="pop-form">
      <label className="st-field"><span>Chercher un emoji</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="feu, idée, moto…" /></label>
      <div className="emojis">{found.map(([e, name]) => <button key={e} type="button" title={name} aria-label={name} onMouseDown={(x) => x.preventDefault()} onClick={() => onPick(e)}>{e}</button>)}</div>
      {!found.length && <p className="text-soft">Aucun emoji ne correspond. {mac ? "Ctrl + ⌘ + Espace" : "Windows + ;"} les affiche tous.</p>}
    </div>
  );
}
