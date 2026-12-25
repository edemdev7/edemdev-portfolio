import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Parallax } from "@/components/motion/Parallax";
import { TLink } from "@/components/motion/TLink";
import { PageScene } from "@/components/scene/Scene";
import { Page } from "@/components/scene/PageHead";
import { Txt, visible } from "@/components/ui/Txt";
import { education } from "@/data/education";
import { profile } from "@/data/profile";
import { section } from "@/data/sections";
import { contact } from "@/data/socials";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.about!;
  return pageMetadata(locale, "/about", title, description);
}

export default async function About({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).about;
  const s = section("about");
  const degree = education.find((e) => e.id === "esgis")!;
  const facts: [string, string][] = [
    [d.name, `${profile.firstName} ${profile.lastName}`], [d.job, profile.title], [d.base, profile.location[locale]],
    [d.since, d.sinceValue], [d.degree, `${degree.title[locale]}, ${degree.school}`],
    [d.speaks, profile.languages.map((x) => `${x.name[locale]} (${x.level[locale].toLowerCase()})`).join(", ")],
  ];
  return (
    <Page id="about">
      <Parallax className="relative">
        <div className="absolute inset-x-0 top-0 h-[min(88svh,820px)]"><PageScene s={s} /><div className="absolute inset-x-0 -bottom-px h-1/2 bg-linear-to-b from-transparent to-ground" /></div>
        <div className="shell relative grid gap-10 pb-10 pt-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-end lg:gap-16 lg:pt-36">
          <div data-cue className="sweep order-2 overflow-hidden rounded shadow-[0_0_0_6px_#fff3e6] lg:order-1"><Image src={profile.images.portrait.src} width={1200} height={1500} alt={d.portraitAlt} priority sizes="(max-width: 1023px) 92vw, 42vw" className="w-full" data-zoom /></div>
          <div className="order-1 lg:order-2">
            <h1><span className="wide block text-[clamp(2.4rem,1rem+3.5vw,4.3rem)]" data-widen data-type="swell">Character</span><span className="mid mt-3 block text-[clamp(1.25rem,2.4vw,2rem)] text-[#ffe3c2]">{s.plain[locale]}</span></h1>
            <div className="mt-8 rounded bg-ground/90 p-5 sm:p-8"><h2 className="!text-[1.6rem]">{d.identity}</h2>
            <dl className="mt-4">
              {facts.map(([k, v]) => (
                <div key={k} className="grid gap-x-6 border-t border-line py-3 sm:grid-cols-[9rem_1fr]"><dt className="text-[#ffd9b5]">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-3" aria-label={d.links} role="group">
              <a href={contact.github.href} target="_blank" rel="noreferrer" className="btn btn-solid">GitHub<ArrowUpRight size={19} aria-hidden /></a>
              <a href={contact.linkedin.href} target="_blank" rel="noreferrer" className="btn btn-line">LinkedIn<ArrowUpRight size={19} aria-hidden /></a>
            </div></div>
          </div>
        </div>
      </Parallax>

      <section className="shell band">
        <div className="max-w-[64ch] text-xl leading-relaxed [&>p+p]:mt-6">{profile.about.map((p, i) => <p key={i} data-lines>{p[locale]}</p>)}</div>
      </section>

      <section className="bg-[#ff8a3d] text-night">
        <div className="shell band">
          <h2>{d.specialties}</h2>
          <ul className="mt-10 grid gap-x-14 gap-y-9 md:grid-cols-2">
            {profile.specialties.map((x) => <li key={x.name.en}><h3 data-wipe className="narrow !text-[clamp(1.7rem,3.2vw,2.7rem)]">{x.name[locale]}</h3><p data-lines className="mt-2 max-w-[46ch] text-lg">{x.text[locale]}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="shell band grid gap-16 lg:grid-cols-[1.35fr_1fr] lg:gap-24">
        <div>
          <h2>{d.approach}</h2>
          <ol className="mt-8">
            {profile.approach.map((x) => <li key={x.name.en} className="border-t border-line py-6"><h3>{x.name[locale]}</h3><p data-lines className="mt-2 max-w-[58ch] text-soft">{x.text[locale]}</p></li>)}
          </ol>
        </div>
        <div className="grid content-start gap-14">
          <div>
            <h2>{d.objectives}</h2>
            <ul className="mt-6 grid gap-4 text-lg">
              {visible(profile.objectives).map((o) => <li key={o.en} className="grid grid-cols-[1.6rem_1fr] gap-2"><span aria-hidden className="mt-[.45em] size-3 rounded-full border-2 border-accent" /><span><Txt v={o} locale={locale} /></span></li>)}
            </ul>
          </div>
          <div>
            <h2>{d.background}</h2>
            <p className="mt-4">{d.backgroundText}</p>
            <TLink href={`/${locale}/experience`} className="link mt-3 inline-block py-2">{d.seeStory}</TLink>
          </div>
          <div>
            <h2>{d.community}</h2>
            <p className="mt-4"><strong className="text-lg font-semibold">{profile.community.name}</strong><br />{profile.community.role[locale]}</p>
            <p className="mt-2 text-soft">{profile.community.text[locale]}</p>
          </div>
        </div>
      </section>
    </Page>
  );
}
