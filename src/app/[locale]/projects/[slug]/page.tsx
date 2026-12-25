import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { notFound } from "next/navigation";
import { TLink } from "@/components/motion/TLink";
import { Page } from "@/components/scene/PageHead";
import { Stars } from "@/components/ui/Stars";
import { Txt, visible } from "@/components/ui/Txt";
import { site } from "@/config/site";
import { criteria, missionNumber, project, projects, type Criterion } from "@/data/projects";
import { locales, type Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { pageMetadata } from "@/lib/seo";
import { todo } from "@/lib/text";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = project(slug);
  return p ? pageMetadata(locale, `/projects/${slug}`, p.name, p.pitch[locale]) : {};
}

export default async function Mission({ params }: Props) {
  const { locale, slug } = await params;
  const p = project(slug);
  if (!p) notFound();
  const d = ui(locale).missions;
  const next = projects[(projects.indexOf(p) + 1) % projects.length]!;
  const role = visible(p.role);
  const Row = ({ k, children }: { k: string; children: React.ReactNode }) => <div className="border-t border-line py-3.5"><dt className="text-soft">{k}</dt><dd className="mt-0.5 text-lg font-semibold">{children}</dd></div>;
  return (
    <Page id="projects">
      <article>
        <header className="mission-head relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.poster} alt="" width={1200} height={750} className="w-full object-cover" />
          <div className="mission-shade absolute inset-0" aria-hidden />
          <div className="shell absolute inset-x-0 bottom-0 pb-2">
            <p className="mid inline-block rounded bg-night px-4 py-2 text-lg">{d.mission} {missionNumber(slug)}</p>
            <h1 data-type="swell" className="wide mt-4 text-[clamp(2.6rem,1rem+7vw,7rem)] [text-shadow:0_2px_30px_#14072e]">{p.name}</h1>
          </div>
        </header>
        {p.screenshots.length > 0 && <section className="shell pt-10" aria-label={d.gallery}>
          <ul className="grid gap-5 md:grid-cols-2">{p.screenshots.map((x, i) => <li key={x.src} data-open><a href={x.src} target="_blank" rel="noreferrer" title={d.enlarge} className="group block overflow-hidden rounded shadow-[0_0_0_2px_#fff3e63d]"><Image src={x.src} width={x.width} height={x.height} alt={x.alt[locale]} loading={i === 0 ? "eager" : "lazy"} sizes="(max-width: 767px) 92vw, 46vw" className="aspect-[23/10] w-full object-cover object-left-top transition-transform duration-500 group-hover:scale-[1.03]" /></a></li>)}</ul>
        </section>}
        <div className="shell grid gap-14 pb-[clamp(3.5rem,8vw,7rem)] pt-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-24">
          <div>
            <p className="max-w-[40ch] text-[clamp(1.35rem,2.3vw,1.9rem)] font-medium leading-snug">{p.pitch[locale]}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {p.demo && <a href={p.demo} target="_blank" rel="noreferrer" data-type="magnet" className="btn btn-solid">{d.demo}<ArrowUpRight size={19} aria-hidden /></a>}
              {p.github && <a href={p.github} target="_blank" rel="noreferrer" className="btn btn-line">{d.github}<ArrowUpRight size={19} aria-hidden /></a>}
            </div>
            <section className="mt-16"><h2>{d.problem}</h2><p data-lines className="mt-4 max-w-[62ch] text-lg">{p.problem[locale]}</p></section>
            <section className="mt-14"><h2>{d.solution}</h2><p data-lines className="mt-4 max-w-[62ch] text-lg">{p.solution[locale]}</p></section>
            <section className="mt-14"><h2>{d.features}</h2>
              <ul className="mt-5 grid gap-x-10 sm:grid-cols-2">{p.features.map((f) => <li key={f.en} className="grid grid-cols-[1.9rem_1fr] border-t border-line py-3"><Check size={20} aria-hidden className="mt-1 text-lagoon" />{f[locale]}</li>)}</ul>
            </section>
            {role.length > 0 && <section className="mt-14"><h2>{d.role}</h2><ul className="mt-5 grid gap-3 text-lg">{role.map((r) => <li key={r.en} className="grid grid-cols-[1.4rem_1fr]"><span aria-hidden className="mt-[.55em] size-2.5 bg-accent" /><span><Txt v={r} locale={locale} /></span></li>)}</ul></section>}
            {p.screenshots.length === 0 && site.showPlaceholders && <p className="mt-14 text-[#ffcf8f]">{d.posterNote}<span className="tag-todo">{ui(locale).toConfirm}</span></p>}
          </div>
          <aside>
            <dl className="lg:sticky lg:top-28">
              <Row k={d.status}>{d.states[p.status]}</Row>
              <Row k={d.type}>{p.type[locale]}</Row>
              <Row k={d.owner}>{p.owner}</Row>
              {(p.stack || site.showPlaceholders) && <Row k={d.stack}>{p.stack ? p.stack.join(", ") : <Txt v={todo(ui("fr").missions.stackTodo, ui("en").missions.stackTodo)} locale={locale} />}</Row>}
              <Row k={d.difficulty}>
                <Stars value={p.criteria.length} label={d.stars(p.criteria.length)} size={28} />
                <span className="mt-4 block text-base font-normal text-soft">{d.why}</span>
                <ul className="mt-2 grid gap-1.5 text-base font-normal">{p.criteria.map((c: Criterion) => <li key={c} className="grid grid-cols-[1.6rem_1fr]"><span aria-hidden className="text-[#ffcf4d]">★</span>{criteria[c][locale]}</li>)}</ul>
              </Row>
              {p.facts && <Row k={`${d.facts} ${p.facts.source}`}>{p.facts.items.map((x) => <span key={x.en} className="block">{x[locale]}</span>)}</Row>}
            </dl>
          </aside>
        </div>
        <nav className="bg-[#ff4f94] text-night" aria-label={d.next}>
          <div className="shell flex flex-wrap items-center justify-between gap-6 py-12">
            <TLink href={`/${locale}/projects/${next.slug}`} poster={next.poster} className="group"><span className="block text-lg">{d.next}</span><span data-slide className="narrow block text-[clamp(2rem,5vw,4rem)] transition-[font-stretch] duration-300 group-hover:[font-stretch:110%]">{next.name}</span></TLink>
            <TLink href={`/${locale}/projects`} className="btn bg-night text-ink hover:bg-plum">{d.all}</TLink>
          </div>
        </nav>
      </article>
    </Page>
  );
}
