import type { Metadata } from "next";
import { TLink } from "@/components/motion/TLink";
import { HomeStage } from "@/components/home/HomeStage";
import { Page } from "@/components/scene/PageHead";
import { site } from "@/config/site";
import { cvFor } from "@/data/cv";
import { experiences } from "@/data/experiences";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { contact } from "@/data/socials";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { formatMonth } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { getSkills } from "@/lib/skills";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.home!;
  return pageMetadata(locale, "", title, description);
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).home;
  const now = experiences.filter((e) => e.end === null);
  const core = getSkills().filter((s) => s.level === "core");
  const person = {
    "@context": "https://schema.org", "@type": "Person", name: "Edem KPOMACHI", jobTitle: "Software Engineer", url: `${site.url}/${locale}`, image: `${site.url}${profile.images.card.src}`,
    email: contact.email, address: { "@type": "PostalAddress", addressLocality: "Sèmè-Podji", addressCountry: "BJ" }, sameAs: [contact.linkedin.href, contact.github.href],
    worksFor: now.map((e) => ({ "@type": "Organization", name: e.company })), knowsAbout: core.map((s) => (typeof s.name === "string" ? s.name : s.name[locale])),
  };
  return (
    <Page id="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <div>{/* The stage stays in place while this part rises over it, for as long as this block lasts. */}
      <HomeStage locale={locale} />

      <div className="rise"><section className="shell band">
        <h2 data-type="wave">{d.briefTitle}</h2>
        <p className="mt-5 max-w-[60ch] text-xl leading-relaxed">{profile.summary[locale]}</p>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <h3>{d.now}</h3>
            {now.map((e) => (
              <p key={e.id} className="mt-3 text-lg"><strong className="font-semibold">{e.company}</strong><br />{e.role[locale]}, {d.since} {formatMonth(e.start, locale)}<br /><span className="text-soft">{e.place[locale]}</span></p>
            ))}
          </div>
          <div>
            <h3>{d.core}</h3>
            <p className="narrow mt-4 text-[clamp(1.35rem,2.2vw,1.95rem)] !leading-[1.35]">
              {core.map((s, i) => <span key={s.id}><span className="whitespace-nowrap">{typeof s.name === "string" ? s.name : s.name[locale]}</span>{i < core.length - 1 && <span className="text-accent">{" / "}</span>}</span>)}
            </p>
            <TLink href={`/${locale}/skills`} className="link mt-5 inline-block py-2">{d.allSkills}</TLink>
          </div>
        </div>
      </section></div>
      </div>

      <section className="shell pb-[clamp(3.5rem,8vw,7rem)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 data-type="wave">{d.missions}</h2>
          <TLink href={`/${locale}/projects`} className="link py-2">{d.allMissions}</TLink>
        </div>
        <ul data-travel className="-mx-[clamp(1.15rem,4vw,3.5rem)] mt-8 flex snap-x gap-4 overflow-x-auto px-[clamp(1.15rem,4vw,3.5rem)] pb-3 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {projects.map((p) => (
            <li key={p.slug} data-mission data-type-zone className="w-[72vw] max-w-[330px] flex-none snap-center lg:w-auto lg:max-w-none">
              <TLink href={`/${locale}/projects/${p.slug}`} poster={p.poster} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span data-frame className="block overflow-hidden rounded"><img src={p.poster} alt="" width={1200} height={750} loading="lazy" className="w-full transition-transform duration-500 group-hover:scale-105" /></span>
                <span data-type="wave" className="mid mt-3 block text-xl motion-reduce:group-hover:text-accent">{p.name}</span>
                <span className="text-soft">{p.type[locale]}</span>
              </TLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-harmattan text-night">
        <div className="shell flex flex-col items-start justify-between gap-7 py-14 lg:flex-row lg:items-center">
          <h2 data-lines className="max-w-[20ch]">{d.readyTitle}</h2>
          <div className="flex flex-wrap gap-3">
            <TLink href={`/${locale}/contact`} data-type="magnet" className="btn bg-night text-ink hover:bg-plum">{d.write}</TLink>
            <a href={cvFor(locale).file} download data-type="magnet" className="btn shadow-[inset_0_0_0_2px_#0d0420] hover:bg-night hover:text-ink">{ui(locale).nav.downloadCv}</a>
          </div>
        </div>
      </section>
    </Page>
  );
}
