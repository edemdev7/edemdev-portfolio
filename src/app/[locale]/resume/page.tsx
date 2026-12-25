import type { Metadata } from "next";
import Image from "next/image";
import { Download, ExternalLink } from "lucide-react";
import { Page, PageHead } from "@/components/scene/PageHead";
import { cvFiles, cvFor } from "@/data/cv";
import { profile } from "@/data/profile";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { formatMonth } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.resume!;
  return pageMetadata(locale, "/resume", title, description);
}

export default async function Resume({ params }: Props) {
  const { locale } = await params;
  const t = ui(locale), d = t.resume, main = cvFor(locale);
  return (
    <Page id="resume">
      <PageHead id="resume" locale={locale} intro={d.intro} />
      <section className="shell grid gap-14 pb-[clamp(3.5rem,8vw,7rem)] pt-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="sr-only">{d.slots}</h2>
          <ol className="grid gap-4">
            {cvFiles.map((c, i) => c.file !== null ? (
              <li key={c.locale} style={{ "--i": i } as React.CSSProperties} data-cue className="slot relative overflow-hidden rounded bg-[linear-gradient(120deg,#1d7f8c,#0f3f5e_70%)] p-5 sm:p-7">
                <div className="flex gap-5">
                  <Image src={profile.images.card.src} width={800} height={800} alt="" sizes="132px" className="size-24 flex-none rounded sm:size-33" />
                  <div>
                    <p className="text-[#c9f5ef]">{i + 1}</p>
                    <h3 className="mid !text-[clamp(1.35rem,2.2vw,1.75rem)]">{d.langs[c.locale]}</h3>
                    <p className="mt-1">Edem KPOMACHI, {profile.title}</p>
                    <p className="text-[#c9f5ef]">PDF, {c.pages} {d.pages}, {c.sizeKb} {locale === "fr" ? "Ko" : "KB"}. {d.updated} {formatMonth(c.updated, locale)}</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={c.file} download data-type="magnet" className="btn btn-solid"><Download size={19} aria-hidden />{d.download}</a>
                  <a href={c.file} target="_blank" rel="noreferrer" className="btn btn-line"><ExternalLink size={18} aria-hidden />{d.open}</a>
                </div>
              </li>
            ) : (
              <li key={c.locale} className="flex min-h-28 items-center gap-5 rounded border-2 border-dashed border-ink/35 p-5 sm:p-7">
                <p className="text-soft">{i + 1}</p><div><h3>{d.langs[c.locale]}</h3><p className="mt-1 text-soft">{d.empty}</p></div>
              </li>
            ))}
          </ol>
          <h2 className="mt-14">{d.profile}</h2>
          <p className="mt-4 max-w-[58ch] text-lg">{profile.summary[locale]}</p>
        </div>
        <div>
          <iframe src={`${main.file}#view=FitH&toolbar=0`} title={d.preview} loading="lazy" className="hidden h-[min(120vh,900px)] w-full rounded border-0 bg-white lg:block" />
          <p className="text-soft lg:hidden">{d.mobileHint}</p>
        </div>
      </section>
    </Page>
  );
}
