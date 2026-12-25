import type { Metadata } from "next";
import { Page, PageHead } from "@/components/scene/PageHead";
import { SkillConsole } from "@/components/skills/SkillConsole";
import { site } from "@/config/site";
import { categories } from "@/data/skills";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { pageMetadata } from "@/lib/seo";
import { axis, getSkills } from "@/lib/skills";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.skills!;
  return pageMetadata(locale, "/skills", title, description);
}

export default async function Skills({ params }: Props) {
  const { locale } = await params;
  const skills = getSkills().filter((s) => s.level !== "unconfirmed" || site.showPlaceholders);
  return (
    <Page id="skills">
      <PageHead id="skills" locale={locale} intro={ui(locale).skills.intro} />
      <section className="shell pb-[clamp(3.5rem,8vw,7rem)] pt-10">
        <SkillConsole locale={locale} skills={skills} categories={categories.map((c) => ({ id: c.id, name: c.name[locale] }))} years={axis().years} />
      </section>
    </Page>
  );
}
