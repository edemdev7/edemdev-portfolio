import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { Page, PageHead } from "@/components/scene/PageHead";
import { profile } from "@/data/profile";
import { contact } from "@/data/socials";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ locale: Locale }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [title, description] = ui(locale).meta.contact!;
  return pageMetadata(locale, "/contact", title, description);
}

export default async function Contact({ params }: Props) {
  const { locale } = await params;
  const d = ui(locale).contact;
  const lines: { k: string; v: string; href?: string; out?: boolean }[] = [
    { k: d.email, v: contact.email, href: `mailto:${contact.email}` },
    { k: d.phone, v: contact.phone.label, href: contact.phone.href },
    { k: d.whatsapp, v: contact.whatsapp.label, href: contact.whatsapp.href, out: true },
    { k: "LinkedIn", v: contact.linkedin.label, href: contact.linkedin.href, out: true },
    { k: "GitHub", v: contact.github.label, href: contact.github.href, out: true },
    { k: d.place, v: profile.location[locale] },
  ];
  return (
    <Page id="contact">
      <PageHead id="contact" locale={locale} intro={d.intro} />
      <section className="shell grid gap-16 pb-[clamp(3.5rem,8vw,7rem)] pt-10 lg:grid-cols-[1.35fr_1fr] lg:gap-24">
        <div><h2 data-type="wave">{d.form}</h2><div className="mt-8"><ContactForm locale={locale} /></div></div>
        <div>
          <h2 data-type="wave">{d.direct}</h2>
          <dl className="mt-8">
            {lines.map((x) => (
              <div key={x.k} className="border-t border-line py-4"><dt className="text-[#cfc6f2]">{x.k}</dt>
                <dd className="mt-0.5 text-lg font-semibold [overflow-wrap:anywhere]">{x.href ? <a href={x.href} className="link" {...(x.out ? { target: "_blank", rel: "noreferrer" } : {})}>{x.v}</a> : x.v}</dd></div>
            ))}
          </dl>
        </div>
      </section>
    </Page>
  );
}
