import { TLink } from "@/components/motion/TLink";
import { menu } from "@/data/sections";
import { contact } from "@/data/socials";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { ReplayIntro } from "./ReplayIntro";

export function Footer({ locale }: { locale: Locale }) {
  const d = ui(locale);
  return (
    <footer className="bg-night">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p data-type="glitch" className="wide w-fit text-3xl">EDEMDEV</p>
          <p className="mt-3 text-soft">{d.footer.line}<br />{d.footer.rights}</p>
          <ReplayIntro href={`/${locale}`} label={d.intro.replay} />
        </div>
        <ul className="grid grid-cols-2 content-start gap-x-6 gap-y-1 md:col-span-1">
          {menu.map((s) => <li key={s.id}><TLink href={`/${locale}${s.path}`} className="trace inline-block py-1.5 hover:text-harmattan">{s.plain[locale]}</TLink></li>)}
        </ul>
        <ul className="grid content-start gap-1">
          <li><a className="link inline-block py-1.5" href={`mailto:${contact.email}`}>{contact.email}</a></li>
          <li><a className="link inline-block py-1.5" href={contact.linkedin.href} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a className="link inline-block py-1.5" href={contact.github.href} target="_blank" rel="noreferrer">GitHub</a></li>
          <li className="pt-3 text-soft">© {new Date().getFullYear()} Edem KPOMACHI</li>
        </ul>
      </div>
    </footer>
  );
}
