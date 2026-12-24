import { site } from "@/config/site";
import { ui } from "@/i18n/translations";
import type { Locale } from "@/i18n/config";
import type { L10n } from "@/lib/text";

/** Renders a bilingual text, with its "to confirm" tag when Edem still has to check it. */
export function Txt({ v, locale }: { v: L10n; locale: Locale }) {
  if (!v.todo) return <>{v[locale]}</>;
  if (!site.showPlaceholders) return null;
  return <span className="text-[#ffcf8f]">{v[locale]}<span className="tag-todo">{ui(locale).toConfirm}</span></span>;
}

/** Keeps placeholders out of lists once they are switched off. */
export const visible = <T extends L10n>(items: T[]) => items.filter((i) => !i.todo || site.showPlaceholders);
