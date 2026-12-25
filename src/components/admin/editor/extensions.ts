import { Extension, Node, textblockTypeInputRule, type Extensions } from "@tiptap/core";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { Highlight } from "@tiptap/extension-highlight";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Heading } from "@tiptap/extension-heading";
import { Placeholder } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { COLORS, FONTS, isVideo, LANGUAGES, MARKERS, safeHref, SIZES, videoFrom } from "@/lib/blog/format";
import { lowlight } from "@/lib/blog/highlight";
import { CodeView, ImageView, VideoView } from "./blocks";

/** An attribute kept as a name of a list, read from and written to data-… */
const named = (attribute: string, list: object, fallback: string | null = null) => ({
  default: fallback,
  parseHTML: (el: HTMLElement) => { const v = el.getAttribute(`data-${attribute}`); return v && Object.hasOwn(list, v) ? v : fallback; },
  renderHTML: (a: Record<string, unknown>) => (a[attribute] ? { [`data-${attribute}`]: a[attribute] } : {}),
});

/** Only our own names are read back: the fonts and colours of Word or of a web page stay there. */
const Style = TextStyle.extend({ parseHTML: () => [{ tag: "span", consuming: false, getAttrs: (el: HTMLElement) => (el.dataset.font || el.dataset.size || el.dataset.color ? {} : false) }] });
const Look = Extension.create({
  name: "look",
  addGlobalAttributes: () => [{ types: ["textStyle"], attributes: { font: named("font", FONTS), size: named("size", SIZES), color: named("color", COLORS) } }],
});

/** « Titre 1 » is an h2 on the page: the title of the article is the h1. Pasted titles keep their own level. */
const Title = Heading.extend({
  parseHTML: () => [1, 2, 3, 4, 5, 6].map((n) => ({ tag: `h${n}`, getAttrs: (el: HTMLElement) => ({ level: Number(el.dataset.level) || Math.min(n, 4) }) })),
  renderHTML: ({ node, HTMLAttributes }) => [`h${Number(node.attrs.level) + 1}`, { ...HTMLAttributes, "data-level": node.attrs.level }, 0],
}).configure({ levels: [1, 2, 3, 4] });

const Marker = Highlight.extend({ addAttributes: () => ({ tone: named("tone", MARKERS, "jaune") }) });

const text = (attribute: string) => ({ default: null, parseHTML: (el: HTMLElement) => el.getAttribute(`data-${attribute}`), renderHTML: (a: Record<string, unknown>) => (a[attribute] ? { [`data-${attribute}`]: a[attribute] } : {}) });

/** Holds the identifier of an image of the library. `sending` marks one on its way: it is never saved. */
const Picture = Node.create({
  name: "image", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ media: text("media"), sending: { default: null, rendered: false }, alt: text("alt"), caption: text("caption"), width: { ...text("width"), default: "pleine" }, align: { ...text("align"), default: "center" } }),
  parseHTML: () => [{ tag: "figure[data-media]" }],
  renderHTML: ({ HTMLAttributes }) => ["figure", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(ImageView),
});

const Film = Node.create({
  name: "video", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ provider: text("provider"), video: text("video"), caption: text("caption") }),
  parseHTML: () => [
    { tag: "figure[data-video]", getAttrs: (el) => (isVideo(el.dataset.provider, el.dataset.video) ? null : false) },
    { tag: "iframe[src]", getAttrs: (el) => videoFrom(el.getAttribute("src") ?? "") ?? false },
  ],
  renderHTML: ({ HTMLAttributes }) => ["figure", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VideoView),
});

/** Short names used by other sites, and by ``` typed at the start of a line. */
const ALIAS: Record<string, string> = { js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript", html: "xml", sh: "bash", shell: "bash", zsh: "bash", py: "python", yml: "yaml", md: "markdown", cs: "csharp", rs: "rust", golang: "go", kt: "kotlin", docker: "dockerfile", toml: "ini", ps1: "powershell" };
const languageOf = (name = "") => { const n = name.toLowerCase(), full = ALIAS[n] ?? n; return Object.hasOwn(LANGUAGES, full) ? full : null; };

const Code = CodeBlockLowlight.extend({
  addInputRules() { return [textblockTypeInputRule({ find: /^```([a-z0-9+#]*)[\s\n]$/i, type: this.type, getAttributes: (m) => ({ language: languageOf(m[1]) ?? "plaintext" }) })]; },
  addNodeView: () => ReactNodeViewRenderer(CodeView),
  addAttributes() {
    return { language: { default: "plaintext", rendered: false, parseHTML: (el: HTMLElement) => {
      const names = [el, el.firstElementChild].flatMap((x) => (x?.className ? String(x.className).split(/\s+/) : []));
      return names.map((c) => languageOf(c.replace(/^(language|lang)-/, ""))).find(Boolean) ?? "plaintext";
    } } };
  },
});
export const extensions = (placeholder: string): Extensions => [
  StarterKit.configure({
    heading: false, codeBlock: false,
    link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: "https", isAllowedUri: (url) => !!safeHref(url) || /^[\w-]+(\.[\w-]+)+/.test(url), HTMLAttributes: { target: null, rel: null, class: null } },
    trailingNode: { notAfter: ["paragraph", "heading", "blockquote", "bulletList", "orderedList"] }, // a line to write on after a picture, a table or some code
    dropcursor: { color: "#b98cff", width: 3 },
  }),
  Title, Style, Look, Marker, Superscript, Subscript,
  TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right"], defaultAlignment: "left" }).extend({
    addGlobalAttributes: () => [{ types: ["heading", "paragraph"], attributes: { textAlign: {
      default: null, parseHTML: (el: HTMLElement) => { const v = el.dataset.align || el.style.textAlign; return v === "center" || v === "right" ? v : null; },
      renderHTML: (a: Record<string, unknown>) => (a.textAlign === "center" || a.textAlign === "right" ? { "data-align": a.textAlign } : {}),
    } } }],
  }),
  TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
  Code.configure({ lowlight, defaultLanguage: "plaintext", enableTabIndentation: true, tabSize: 2 }),
  Picture, Film,
  Placeholder.configure({ placeholder: ({ node }) => (node.type.name === "heading" ? `Titre ${node.attrs.level as number}` : placeholder), showOnlyCurrent: true, includeChildren: false }),
];

/** What other programs put on the clipboard, before the editor reads it. */
export function tidyPaste(html: string): string {
  const page = new DOMParser().parseFromString(html, "text/html");
  page.querySelectorAll("style, script, meta, title, link").forEach((e) => e.remove());
  // Google Docs wraps everything in a <b> that is not bold.
  page.querySelectorAll('b[id^="docs-internal-guid"]').forEach((e) => e.replaceWith(...e.childNodes));
  page.querySelectorAll<HTMLElement>('b, strong').forEach((e) => { if (/^(normal|400)$/.test(e.style.fontWeight)) e.replaceWith(...e.childNodes); });
  // Word writes its lists as ordinary paragraphs.
  page.querySelectorAll<HTMLElement>('p[style*="mso-list"], p.MsoListParagraph, p[class^="MsoListParagraph"]').forEach((p) => {
    if (!/mso-list:\s*l/i.test(p.getAttribute("style") ?? "")) return;
    const sign = p.querySelector('[style*="mso-list:Ignore"], [style*="mso-list: Ignore"]'), ordered = /^\s*[\da-z]+[.)]/i.test(sign?.textContent ?? "");
    sign?.remove();
    const li = page.createElement("li"), kind = ordered ? "OL" : "UL", before = p.previousElementSibling;
    li.append(...p.childNodes);
    if (before?.tagName === kind && before.hasAttribute("data-word")) { before.append(li); p.remove(); } else { const list = page.createElement(kind); list.setAttribute("data-word", ""); list.append(li); p.replaceWith(list); }
  });
  return page.body.innerHTML;
}
