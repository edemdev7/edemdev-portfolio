"use client";
import { AnimatePresence, m } from "framer-motion";
import { Download, Mail, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TLink } from "@/components/motion/TLink";
import { cvFor } from "@/data/cv";
import { menu, section, sectionOf } from "@/data/sections";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { LocaleSwitch } from "./LocaleSwitch";
import { SoundToggle } from "./SoundToggle";

export function Header({ locale }: { locale: Locale }) {
  const d = ui(locale).nav;
  const pathname = usePathname();
  const current = sectionOf(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cv = cvFor(locale);
  const theme = { "--ground": current.ground, "--accent": current.accent } as React.CSSProperties;

  useEffect(() => {
    const read = () => { setScrolled(window.scrollY > 40); setPast(window.scrollY > window.innerHeight * 0.55); };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [pathname]);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { const el = dialog.current; if (open) el?.showModal(); else if (el?.open) el.close(); }, [open]);

  return (
    <>
      <header className="site-header" data-solid={scrolled} data-quiet={current.id === "home" && !past} style={theme}>
        <div className="shell flex h-full items-center justify-between gap-4">
          <TLink href={`/${locale}`} aria-label={d.home} data-type="glitch" className="wide text-[1.15rem]">EDEMDEV</TLink>
          <nav aria-label={d.label} className="links hidden nav:block">
            <ul className="flex items-stretch gap-1">
              {menu.map((s) => {
                const active = current.id === s.id;
                return (
                  <li key={s.id}>
                    <TLink href={`/${locale}${s.path}`} aria-current={active ? "page" : undefined} className={`relative block px-3 py-2 leading-tight ${active ? "text-ink" : "text-soft hover:text-ink"}`}>
                      <span className="mid block whitespace-nowrap text-[.95rem]">{s.game}</span>
                      <span className="block text-[.8125rem]">{s.plain[locale]}</span>
                      {active && <m.span layoutId="nav-mark" className="absolute inset-x-3 -bottom-0.5 h-[3px] bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    </TLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex items-center gap-1">
            <LocaleSwitch locale={locale} label={d.language} />
            <SoundToggle labels={{ on: d.soundOn, off: d.soundOff }} />
            <a href={cv.file} download aria-label={d.downloadCv} title={d.downloadCv} className="ms-1 hidden h-11 items-center gap-2 rounded bg-accent px-3 font-semibold text-night hover:bg-ink nav:inline-flex"><Download size={18} aria-hidden />{d.cvShort}</a>
          </div>
        </div>
      </header>

      {/* Phone and tablet: everything within reach of the thumb. */}
      <div className="dock nav:hidden" style={theme}>
        <div className="mx-auto flex max-w-md items-stretch gap-1 rounded-lg bg-night p-1.5 shadow-[0_0_0_1.5px_#fff3e63d]">
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex min-h-12 flex-1 items-center gap-3 rounded bg-accent px-4 text-night">
            <Menu size={22} aria-hidden /><span className="mid text-[1.05rem]">{d.menu}</span>
          </button>
          <a href={cv.file} download aria-label={d.downloadCv} className="flex min-h-12 items-center gap-2 rounded px-4"><Download size={20} aria-hidden />{d.cvShort}</a>
          <TLink href={`/${locale}/contact`} aria-label={section("contact").plain[locale]} className="grid min-h-12 w-13 place-items-center rounded"><Mail size={21} aria-hidden /></TLink>
        </div>
      </div>

      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={d.menu} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent text-ink">
        <AnimatePresence>
          {open && (
            <m.div initial={{ y: "18%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="flex h-full flex-col overflow-y-auto px-5 pb-6 pt-4" style={{ ...theme, background: current.ground }}>
              <div className="flex items-center justify-between">
                <span className="wide text-[1.15rem]">EDEMDEV</span>
                <button type="button" onClick={() => setOpen(false)} aria-label={d.close} className="grid size-12 place-items-center rounded"><X size={26} aria-hidden /></button>
              </div>
              <ul className="mt-auto">
                {menu.map((s, i) => (
                  <m.li key={s.id} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }} className="border-t border-line">
                    <TLink href={`/${locale}${s.path}`} aria-current={current.id === s.id ? "page" : undefined}
                      onClick={(e) => { if (current.id === s.id && pathname === `/${locale}${s.path}`) { e.preventDefault(); } setOpen(false); }}
                      className="flex min-h-[62px] items-center justify-between gap-3 py-2">
                      <span className="mid text-[1.55rem]" style={{ color: current.id === s.id ? s.accent : undefined }}>{s.game}</span>
                      <span className="text-soft">{s.plain[locale]}</span>
                    </TLink>
                  </m.li>
                ))}
              </ul>
            </m.div>
          )}
        </AnimatePresence>
      </dialog>
    </>
  );
}
