import type { Metadata } from "next";
import { Explorer } from "@/components/blog/Explorer";
import { Page, PageHead } from "@/components/scene/PageHead";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { findArticles, listTerms } from "@/lib/blog/public";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
/** Built once, refreshed when the studio publishes, and every five minutes for the scheduled articles. */
export const revalidate = 300;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.blog!;
  return pageMetadata(locale, "/blog", title, description);
}

export default async function Blog({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).blog, [first, terms] = await Promise.all([findArticles(locale, {}), listTerms(locale)]);
  return (
    <Page id="blog">
      <PageHead id="blog" locale={locale} intro={d.intro} />
      {first.total ? <Explorer locale={locale} first={first} {...terms} />
        : <section className="shell pb-[clamp(5rem,11vw,10rem)] pt-10"><h2>{d.emptyTitle}</h2><p className="mt-4 text-lg text-soft">{d.empty}</p></section>}
    </Page>
  );
}
