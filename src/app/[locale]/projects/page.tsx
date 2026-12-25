import type { Metadata } from "next";
import { MissionCard } from "@/components/missions/MissionCard";
import { Page, PageHead } from "@/components/scene/PageHead";
import { missionNumber, projects } from "@/data/projects";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.projects!;
  return pageMetadata(locale, "/projects", title, description);
}

export default async function Projects({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).missions;
  return (
    <Page id="projects">
      <PageHead id="projects" locale={locale} intro={d.intro} />
      <section className="shell grid gap-x-14 gap-y-20 pb-[clamp(4rem,9vw,8rem)] pt-10 lg:grid-cols-2 lg:[&>*:nth-child(even)]:mt-28">
        {projects.map((p, i) => (
          <MissionCard key={p.slug} big={i < 2} late={i % 2 === 1}
            l={{ mission: d.mission, play: d.play, difficulty: d.difficulty, stars: d.stars(p.criteria.length), type: d.type, status: d.status, stack: d.stack }}
            c={{ href: `/${locale}/projects/${p.slug}`, number: missionNumber(p.slug), name: p.name, type: p.type[locale], pitch: p.pitch[locale], poster: p.poster, stars: p.criteria.length, status: d.states[p.status], stack: p.stack?.join(", ") ?? "" }} />
        ))}
      </section>
    </Page>
  );
}
