import type { ReactNode } from "react";
import type { Doc } from "@/db/schema";
import { ui } from "@/i18n/translations";
import { ArticleBody, headingsOf, type BodyMedia } from "./ArticleBody";
import { poster, showDate, srcSet } from "./picture";

type Props = {
  locale: "fr" | "en"; title: string; subtitle: string; author: string; date: string; updated?: string; category: ReactNode; tags: ReactNode[]; minutes: number; views?: number;
  cover: BodyMedia | null; doc: Doc; media: BodyMedia[]; share?: ReactNode;
};

/** The article as readers see it: the public page and the preview of the studio both show this. */
export function ArticleView({ locale, title, subtitle, author, date, updated, category, tags, minutes, views, cover, doc, media, share }: Props) {
  const d = ui(locale).blog, contents = headingsOf(doc), toc = contents.length >= 3;
  const list = <ol>{contents.map((h) => <li key={h.id} data-deep={h.level > 1 || undefined}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol>;
  // Corrected the same day is not news.
  const later = updated && new Date(updated).getTime() - new Date(date).getTime() > 86_400_000;
  return (
    <article className="art-page" lang={locale}>
      <header className={cover ? "mission-head art-head relative" : "art-head art-plain"}>
        {cover && <><img src={poster(cover)} srcSet={srcSet(cover)} sizes="100vw" width={cover.width} height={cover.height} alt={cover.alt} fetchPriority="high" className="w-full object-cover" /><div className="mission-shade absolute inset-0" aria-hidden /></>}
        <div className="shell art-title">
          {category && <p className="mid inline-block rounded bg-night px-4 py-2 text-lg">{category}</p>}
          <h1 className="wide">{title || (locale === "fr" ? "Sans titre" : "Untitled")}</h1>
        </div>
      </header>
      <div className="shell art-grid" data-toc={toc || undefined}>
        {toc && <nav className="art-toc" aria-label={d.contents}><p className="mid">{d.contents}</p>{list}</nav>}
        <div className="min-w-0">
          {subtitle && <p className="art-sub">{subtitle}</p>}
          <p className="art-by"><span className="text-ink">{d.by} {author}</span><time dateTime={date}>{showDate(date, locale)}</time><span>{d.minutes(minutes)}</span>{!!views && <span>{d.views(views)}</span>}{later && <span>{d.updated} <time dateTime={updated}>{showDate(updated, locale)}</time></span>}</p>
          {share}
          {toc && <details className="art-toc-small"><summary>{d.contents}</summary>{list}</details>}
          <div className="art-text"><ArticleBody doc={doc} media={media} locale={locale} /></div>
          {tags.length > 0 && <ul className="art-tags" aria-label={d.tags}>{tags.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        </div>
      </div>
    </article>
  );
}
