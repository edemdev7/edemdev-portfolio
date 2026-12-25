import type { Metadata } from "next";
import { Page, PageHead } from "@/components/scene/PageHead";
import { Road } from "@/components/story/Road";
import { Timeline, type Row } from "@/components/story/Timeline";
import { Txt, visible } from "@/components/ui/Txt";
import { site } from "@/config/site";
import { cvFor } from "@/data/cv";
import { education } from "@/data/education";
import { experiences } from "@/data/experiences";
import { section } from "@/data/sections";
import { skillDef } from "@/data/skills";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { formatDuration, formatMonth, monthsBetween } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { axis } from "@/lib/skills";

const stops = experiences.map((e) => ({ id: e.id, sign: e.start.slice(0, 4) }));

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.experience!;
  return pageMetadata(locale, "/experience", title, description);
}

export default async function Experience({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).story;
  const { years, place } = axis();
  const rows: Row[] = experiences.map((e) => ({
    id: e.id, company: e.company, role: e.role[locale], kind: d.kinds[e.kind], place: e.place[locale], url: e.url, ongoing: e.end === null,
    period: `${formatMonth(e.start, locale)} – ${e.end ? formatMonth(e.end, locale) : d.present}`,
    duration: formatDuration(monthsBetween(e.start, e.end), locale), ...place(e.start, e.end),
    body: (
      <>
        <p className="mt-5 max-w-[58ch] text-[clamp(1.2rem,1.8vw,1.5rem)] font-medium leading-snug">{e.summary[locale]}</p>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          {visible(e.tasks).length > 0 && <div>
            <h4 className="mid text-lg">{d.tasks}</h4>
            <ul className="mt-3 grid gap-2.5">{visible(e.tasks).map((x) => <li key={x.en} className="grid grid-cols-[1.2rem_1fr]"><span aria-hidden className="mt-[.6em] size-2 bg-accent" /><span><Txt v={x} locale={locale} /></span></li>)}</ul>
          </div>}
          <div className="grid content-start gap-8">
            {e.skills.length > 0 && <div>
              <h4 className="mid text-lg">{d.tech}</h4>
              <p className="mt-3 leading-loose">{e.skills.map((id, i) => { const n = skillDef(id).name; return <span key={id}>{typeof n === "string" ? n : n[locale]}{i < e.skills.length - 1 ? ", " : ""}</span>; })}</p>
            </div>}
            {e.results && visible(e.results).length > 0 && <div>
              <h4 className="mid text-lg">{d.results}</h4>
              <ul className="mt-3 grid gap-2">{visible(e.results).map((x) => <li key={x.en}><Txt v={x} locale={locale} /></li>)}</ul>
            </div>}
          </div>
        </div>
      </>
    ),
  }));
  return (
    <Page id="experience">
      <PageHead id="experience" locale={locale} intro={d.intro} />
      <section>
        <h2 className="sr-only">{d.chart}</h2>
        <Road s={section("experience")} stops={stops}><Timeline rows={rows} years={years} visit={d.visit} /></Road>
      </section>
      <section className="bg-[#ff5d94] text-night">
        <div className="shell band">
          <h2>{d.education}</h2>
          <ol className="mt-10">
            {education.map((e) => (
              <li key={e.id} className="grid gap-x-10 gap-y-2 border-t-2 border-night/80 py-6 lg:grid-cols-[1fr_1.7fr_1fr]">
                <p className="font-semibold">{formatMonth(e.start, locale)} – {formatMonth(e.end, locale)}</p>
                <div><h3 data-wipe className="narrow !text-[clamp(1.5rem,2.6vw,2.1rem)]">{e.title[locale]}</h3><p className="mt-1 text-lg">{e.school}, {e.place[locale]}</p></div>
                {(!e.status.todo || site.showPlaceholders) && <p>{e.status.todo
                  ? <span>{e.status[locale]} <span className="inline-block rounded-sm border-[1.5px] border-dashed border-night px-2 font-semibold">{ui(locale).toConfirm}</span></span>
                  : e.status[locale]}</p>}
              </li>
            ))}
          </ol>
          <a href={cvFor(locale).file} download data-type="magnet" className="btn mt-6 bg-night text-ink hover:bg-plum">{ui(locale).nav.downloadCv}</a>
        </div>
      </section>
    </Page>
  );
}
