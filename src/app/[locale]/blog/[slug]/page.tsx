import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArticleCard } from "@/components/blog/ArticleCard";
import { ArticleView } from "@/components/blog/ArticleView";
import { poster } from "@/components/blog/picture";
import { Share } from "@/components/blog/Share";
import { TLink } from "@/components/motion/TLink";
import { Page } from "@/components/scene/PageHead";
import { site } from "@/config/site";
import { profile } from "@/data/profile";
import { isLocale, type Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { findMoved, readArticle } from "@/lib/blog/public";
import { SLUG } from "@/lib/blog/rules";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
/** Each article becomes a static page at its first visit. A new one needs no new version of the site. */
export const dynamicParams = true;
export const revalidate = 300;
export const generateStaticParams = () => [];
const open = async ({ params }: Props) => { const { locale, slug } = await params; if (!isLocale(locale)) notFound(); return { locale, slug, a: SLUG.test(slug) && slug.length <= 90 ? await readArticle(locale, slug) : null }; };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug, a } = await open(props);
  if (!a) return {};
  const base = pageMetadata(locale, `/blog/${slug}`, a.seoTitle || a.title, a.seoDescription || a.description), other = locale === "fr" ? "en" : "fr";
  const images = a.cover ? [{ url: poster(a.cover), alt: a.cover.alt || a.title }] : base.openGraph?.images;
  return {
    ...base,
    alternates: { canonical: `/${locale}/blog/${slug}`, languages: { [locale]: `/${locale}/blog/${slug}`, ...(a.otherSlug ? { [other]: `/${other}/blog/${a.otherSlug}` } : {}) } },
    openGraph: { ...base.openGraph, type: "article", publishedTime: a.date, modifiedTime: a.updated, authors: [site.url], tags: a.tags.map((t) => t.name), images },
    twitter: { ...base.twitter, images },
  };
}

export default async function Article(props: Props) {
  const { locale, slug, a } = await open(props);
  if (!a) {
    if (!SLUG.test(slug)) notFound();
    const moved = await findMoved(locale, slug);
    if (moved.slug && moved.slug !== slug) permanentRedirect(`/${locale}/blog/${moved.slug}`);
    if (moved.known) redirect(`/${locale}/blog`); // exists, but not in this language yet
    notFound();
  }
  const d = ui(locale).blog, url = `${site.url}/${locale}/blog/${slug}`;
  return (
    <Page id="blog">
      <div className="radio-progress" aria-hidden />
      <ArticleView locale={locale} title={a.title} subtitle={a.subtitle} author={`${profile.firstName} ${profile.lastName}`} date={a.date} updated={a.updated} minutes={a.minutes} views={a.views} cover={a.cover} doc={a.content} media={a.media}
        category={a.category && <TLink href={`/${locale}/blog?category=${a.category.slug}`}>{a.category.name}</TLink>}
        tags={a.tags.map((t) => <TLink key={t.slug} href={`/${locale}/blog?tag=${t.slug}`}>{t.name}</TLink>)}
        share={<Share url={url} title={a.title} locale={locale} />} />
      <div className="shell radio-end"><Share url={url} title={a.title} locale={locale} /><TLink href={`/${locale}/blog`} className="btn btn-line"><ArrowLeft size={18} aria-hidden />{d.back}</TLink></div>
      {a.similar.length > 0 && <section className="shell pb-[clamp(3.5rem,8vw,7rem)]"><h2>{d.similar}</h2><div className="radio-grid !mt-8">{a.similar.map((c) => <ArticleCard key={c.slug} c={c} locale={locale} />)}</div></section>}
      {(a.previous || a.next) && <nav className="radio-nav" aria-label={`${d.previous}, ${d.next}`}><div className="shell">
        {([[a.previous, d.previous, "start"], [a.next, d.next, "end"]] as const).map(([c, name, side]) => (c ? <TLink key={side} href={`/${locale}/blog/${c.slug}`} poster={c.cover ? poster(c.cover) : undefined} data-side={side}><span>{name}</span><strong>{c.title}</strong></TLink> : <span key={side} />))}
      </div></nav>}
    </Page>
  );
}
