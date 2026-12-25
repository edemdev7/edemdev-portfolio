import { Fragment, type ReactNode } from "react";
import type { Doc } from "@/db/schema";
import { cleanDoc, LANGUAGES, safeHref, VIDEOS, type Language, type Mark, type Node, type Provider } from "@/lib/blog/format";
import { lowlight } from "@/lib/blog/highlight";
import { slugify } from "@/lib/blog/text";
import { Video } from "./Video";

export type BodyMedia = { id: string; url: string; width: number; height: number; alt: string; sizes: { width: number; url: string }[] };
type Tree = { type: string; value?: string; properties?: { className?: string[] }; children?: Tree[] };
const colored = (n: Tree, key: number): ReactNode => (n.type === "text" ? n.value : <span key={key} className={n.properties?.className?.join(" ")}>{n.children?.map(colored)}</span>);

type Attrs = { textAlign?: string; level?: number; start?: number; language?: Language; media?: string; alt?: string; caption?: string; width?: keyof typeof SHARE; align?: string; provider?: Provider; video?: string };
const words = (n: Node): string => n.text ?? n.content?.map(words).join("") ?? "";
/** One address per title, the same in the text and in the contents list. */
function anchors() { const seen = new Map<string, number>(); return (n: Node) => { const base = slugify(words(n)) || "section", k = seen.get(base) ?? 0; seen.set(base, k + 1); return k ? `${base}-${k + 1}` : base; }; }
/** « Titre 1 » and « Titre 2 » of the text, for the contents list. Titles inside a quote or a table stay out of it. */
export function headingsOf(doc: Doc) {
  const id = anchors(), out: { id: string; text: string; level: number }[] = [];
  const walk = (n: Node, top: boolean) => { if (n.type === "heading") { const at = id(n), text = words(n).trim(), level = Number(n.attrs?.level); if (top && text && level <= 2) out.push({ id: at, text, level }); } else n.content?.forEach((c) => walk(c, false)); };
  (cleanDoc(doc)?.content as Node[] | undefined)?.forEach((n) => walk(n, true));
  return out;
}
const SHARE = { petite: 0.45, moyenne: 0.7, pleine: 1 } as const;

/**
 * Turns the saved structure into elements, one known block at a time. There is no HTML to inject anywhere: a script typed
 * in an article is only text. Used by the preview of the studio and by the public page.
 */
export function ArticleBody({ doc, media, locale }: { doc: Doc; media: BodyMedia[]; locale: "fr" | "en" }) {
  const clean = cleanDoc(doc);
  if (!clean) return null;
  const id = anchors();

  const mark = (inside: ReactNode, m: Mark): ReactNode => {
    const a = (m.attrs ?? {}) as Record<string, string>;
    switch (m.type) {
      case "bold": return <strong>{inside}</strong>;
      case "italic": return <em>{inside}</em>;
      case "underline": return <u>{inside}</u>;
      case "strike": return <s>{inside}</s>;
      case "code": return <code>{inside}</code>;
      case "superscript": return <sup>{inside}</sup>;
      case "subscript": return <sub>{inside}</sub>;
      case "highlight": return <mark data-tone={a.tone}>{inside}</mark>;
      case "textStyle": return <span data-font={a.font} data-size={a.size} data-color={a.color}>{inside}</span>;
      case "link": { const href = safeHref(a.href); return href ? <a href={href} {...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inside}</a> : inside; }
      default: return inside;
    }
  };
  const all = (list: Node[] = []): ReactNode => list.map((n, i) => <Fragment key={i}>{block(n)}</Fragment>);
  const block = (n: Node): ReactNode => {
    const a = (n.attrs ?? {}) as Attrs, side = { "data-align": a.textAlign };
    switch (n.type) {
      case "text": return (n.marks ?? []).reduceRight<ReactNode>(mark, n.text);
      case "hardBreak": return <br />;
      case "paragraph": return <p {...side}>{n.content ? all(n.content) : <br />}</p>;
      case "heading": {
        // The title of the article is the only h1 of the page: « Titre 1 » in the text is an h2, and so on.
        const Tag = `h${Number(a.level) + 1}` as "h2";
        return <Tag id={id(n)} data-level={a.level} {...side}>{all(n.content)}</Tag>;
      }
      case "blockquote": return <blockquote>{all(n.content)}</blockquote>;
      case "bulletList": return <ul>{all(n.content)}</ul>;
      case "orderedList": return <ol start={a.start}>{all(n.content)}</ol>;
      case "listItem": return <li>{all(n.content)}</li>;
      case "horizontalRule": return <hr />;
      case "codeBlock": {
        const language = a.language ?? "plaintext", text = words(n);
        return <div className="art-code">{language !== "plaintext" && <span className="art-lang">{LANGUAGES[language]}</span>}<pre tabIndex={0}><code>{language === "plaintext" ? text : (lowlight.highlight(language, text).children as Tree[]).map(colored)}</code></pre></div>;
      }
      case "image": {
        const m = media.find((x) => x.id === a.media), width = a.width ?? "pleine";
        if (!m) return null;

        return <figure className="art-img" data-width={width} data-align={a.align}><img src={m.url} srcSet={m.sizes.map((s) => `${s.url} ${s.width}w`).join(", ")} sizes={`(max-width: 760px) 92vw, ${Math.round(760 * SHARE[width])}px`} width={m.width} height={m.height} alt={a.alt ?? m.alt} loading="lazy" decoding="async" />{a.caption && <figcaption>{a.caption}</figcaption>}</figure>;
      }
      case "video": {
        const provider = a.provider!, { name } = VIDEOS[provider];
        return <figure className="art-video"><div><Video provider={provider} video={a.video!} title={a.caption ?? name} label={locale === "fr" ? `Lire la vidéo sur ${name}` : `Play the video on ${name}`} /></div>{a.caption && <figcaption>{a.caption}</figcaption>}</figure>;
      }
      case "table": {
        const rows = n.content ?? [], first = rows[0]?.content?.every((c) => c.type === "tableHeader");
        const row = (r: Node, i: number) => <tr key={i}>{r.content?.map((c, k) => { const t = (c.attrs ?? {}) as Record<string, number>; return c.type === "tableHeader" ? <th key={k} scope={first && !i ? "col" : "row"} colSpan={t.colspan} rowSpan={t.rowspan}>{all(c.content)}</th> : <td key={k} colSpan={t.colspan} rowSpan={t.rowspan}>{all(c.content)}</td>; })}</tr>;
        return <div className="art-table" tabIndex={0} role="group" aria-label={locale === "fr" ? "Tableau" : "Table"}><table>{first && <thead>{row(rows[0]!, 0)}</thead>}<tbody>{rows.slice(first ? 1 : 0).map((r, i) => row(r, i + 1))}</tbody></table></div>;
      }
      default: return null;
    }
  };
  return <div className="art" lang={locale}>{all(clean.content as Node[])}</div>;
}
