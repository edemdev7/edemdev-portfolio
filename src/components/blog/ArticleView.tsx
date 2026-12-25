import type { Doc } from "@/db/schema";
import { ArticleBody, type BodyMedia } from "./ArticleBody";

type Props = { locale: "fr" | "en"; title: string; subtitle: string; author: string; date: string; category: string | null; tags: string[]; minutes: number; cover: BodyMedia | null; doc: Doc; media: BodyMedia[] };

/** The article as readers will see it. */
export function ArticleView({ locale, title, subtitle, author, date, category, tags, minutes, cover, doc, media }: Props) {
  const day = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Porto-Novo" }).format(new Date(date));
  return (
    <article className="art-page" lang={locale}>
      {cover && <img className="art-cover" src={cover.url} srcSet={cover.sizes.map((s) => `${s.url} ${s.width}w`).join(", ")} sizes="100vw" width={cover.width} height={cover.height} alt={cover.alt} />}
      <header>
        {category && <p className="art-cat">{category}</p>}
        <h1>{title || (locale === "fr" ? "Sans titre" : "Untitled")}</h1>
        {subtitle && <p className="art-sub">{subtitle}</p>}
        <p className="art-by">{author}, <time dateTime={date}>{day}</time>, {minutes}{"\u00a0"}min {locale === "fr" ? "de lecture" : "read"}</p>
      </header>
      <ArticleBody doc={doc} media={media} locale={locale} />
      {tags.length > 0 && <ul className="art-tags">{tags.map((t) => <li key={t}>{t}</li>)}</ul>}
    </article>
  );
}
