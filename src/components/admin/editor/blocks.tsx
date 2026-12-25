"use client";
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, Play, Trash2 } from "lucide-react";
import { ALIGNS, LANGUAGES, VIDEOS, WIDTHS, type Provider } from "@/lib/blog/format";
import { useMedia, useSending } from "./library";

const SIDES = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

function Caption({ value, onChange }: { value: string | null; onChange: (v: string) => void }) {
  return <input className="art-caption" value={value ?? ""} maxLength={300} placeholder="Légende, facultative" aria-label="Légende" onChange={(e) => onChange(e.target.value)} />;
}

export function ImageView({ node, updateAttributes, deleteNode, selected, editor, getPos }: NodeViewProps) {
  const a = node.attrs as { media: string | null; sending: string | null; alt: string | null; caption: string | null; width: string; align: string };
  const media = useMedia(a.media), sending = useSending(a.sending);
  const pick = () => { const at = getPos(); if (at !== undefined) editor.commands.setNodeSelection(at); };
  if (a.sending) return (
    <NodeViewWrapper as="figure" className="art-img" data-width="pleine" contentEditable={false}>
      <div className="ed-sending">{sending && <img src={sending.preview} alt="" />}<p role="status">{!sending ? "Envoi interrompu" : sending.share < 1 ? `Envoi, ${Math.round(sending.share * 100)} %` : "Préparation de l'image…"}</p></div>
    </NodeViewWrapper>
  );
  return (
    <NodeViewWrapper as="figure" className="art-img" data-width={a.width} data-align={a.align} data-selected={selected || undefined}>
      <div className="art-frame" data-drag-handle onClick={pick}>{media ? <img src={media.sizes.find((s) => s.width >= 960)?.url ?? media.url} alt={a.alt ?? media.alt} width={media.width} height={media.height} draggable={false} /> : <p className="ed-missing">Cette image n&apos;est plus dans la bibliothèque.</p>}</div>
      {selected && (
        <div className="ed-tools" contentEditable={false}>
          <div role="group" aria-label="Taille">{Object.entries(WIDTHS).map(([k, name]) => <button key={k} type="button" aria-pressed={a.width === k} onClick={() => updateAttributes({ width: k })}>{name}</button>)}</div>
          {a.width !== "pleine" && <div role="group" aria-label="Alignement">{Object.entries(ALIGNS).map(([k, name]) => { const Icon = SIDES[k as keyof typeof SIDES]; return <button key={k} type="button" aria-pressed={a.align === k} aria-label={name} title={name} onClick={() => updateAttributes({ align: k })}><Icon size={18} aria-hidden /></button>; })}</div>}
          <button type="button" aria-label="Retirer l'image" title="Retirer l'image" onClick={deleteNode}><Trash2 size={17} aria-hidden /></button>
          <label>Description pour les lecteurs d&apos;écran<input value={a.alt ?? ""} maxLength={300} placeholder={media?.alt || "Ce qu'on y voit"} onChange={(e) => updateAttributes({ alt: e.target.value })} /></label>
        </div>
      )}
      <Caption value={a.caption} onChange={(caption) => updateAttributes({ caption })} />
    </NodeViewWrapper>
  );
}

export function VideoView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const provider = VIDEOS[node.attrs.provider as Provider];
  return (
    <NodeViewWrapper as="figure" className="art-video" data-selected={selected || undefined}>
      <div data-drag-handle><span className="art-still"><span className="art-play"><Play size={30} fill="currentColor" aria-hidden /></span><span>Vidéo {provider?.name}</span></span></div>
      {selected && <div className="ed-tools" contentEditable={false}><a href={provider?.page(node.attrs.video as string)} target="_blank" rel="noreferrer">Vérifier la vidéo</a><button type="button" aria-label="Retirer la vidéo" title="Retirer la vidéo" onClick={deleteNode}><Trash2 size={17} aria-hidden /></button></div>}
      <Caption value={node.attrs.caption as string | null} onChange={(caption) => updateAttributes({ caption })} />
    </NodeViewWrapper>
  );
}

export function CodeView({ node, updateAttributes }: NodeViewProps) {
  const language = node.attrs.language as string;
  return (
    <NodeViewWrapper className="art-code ed-code">
      <select contentEditable={false} aria-label="Langage du code" value={Object.hasOwn(LANGUAGES, language) ? language : "plaintext"} onChange={(e) => { updateAttributes({ language: e.target.value }); try { localStorage.setItem("studio:langage", e.target.value); } catch { /* only a convenience */ } }}>
        {Object.entries(LANGUAGES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
      </select>
      <pre spellCheck={false}><NodeViewContent<"code"> as="code" /></pre>
    </NodeViewWrapper>
  );
}
