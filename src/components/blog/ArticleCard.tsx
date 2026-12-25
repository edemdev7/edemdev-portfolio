import { TLink } from "@/components/motion/TLink";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import type { Card } from "@/lib/blog/public";
import { poster, showDate, srcSet } from "./picture";

export function ArticleCard({ c, locale, lead, eager }: { c: Card; locale: Locale; lead?: string; eager?: boolean }) {
  const d = ui(locale).blog, href = `/${locale}/blog/${c.slug}`, img = c.cover ? poster(c.cover) : undefined;
  return (
    <article data-mission className={`radio-card group ${lead ? "radio-lead" : ""}`}>
      <div data-frame data-open className="relative overflow-hidden rounded bg-plum">
        <TLink href={href} poster={img} tabIndex={-1} aria-hidden className="block aspect-[16/10]">
          {c.cover && <img src={img} srcSet={srcSet(c.cover)} sizes={lead ? "(max-width: 1023px) 94vw, 58vw" : "(max-width: 639px) 94vw, (max-width: 1023px) 46vw, 30vw"} alt="" width={c.cover.width} height={c.cover.height} loading={eager ? undefined : "lazy"} fetchPriority={lead ? "high" : undefined} decoding="async" className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]" />}
        </TLink>
        {c.category && <p className="mid pointer-events-none absolute left-0 top-0 rounded-br bg-ground px-3.5 py-2">{c.category.name}</p>}
      </div>
      <div className="min-w-0">
        {lead && <p className="mb-3 font-semibold text-accent">{lead}</p>}
        <h2 className="radio-title"><TLink href={href} poster={img} className="hover:text-accent">{c.title}</TLink></h2>
        <p className="mt-3 text-soft">{c.description}</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[.95rem] text-soft"><time dateTime={c.date}>{showDate(c.date, locale)}</time><span>{d.minutes(c.minutes)}</span>{c.views > 0 && <span>{d.views(c.views)}</span>}</p>
        {lead && <TLink href={href} poster={img} data-type="magnet" className="btn btn-solid mt-6">{d.read}</TLink>}
      </div>
    </article>
  );
}
