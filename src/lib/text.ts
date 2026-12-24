import type { Locale } from "@/i18n/config";

/** A text in both languages. `todo` marks information Edem still has to confirm. */
export type L10n = { fr: string; en: string; todo?: true };

export const l = (fr: string, en: string): L10n => ({ fr, en });

/** Placeholder: shown with a visible "to confirm" tag, or removed entirely (see config/site.ts). */
export const todo = (fr: string, en: string): L10n => ({ fr, en, todo: true });

export const t = (value: L10n, locale: Locale) => value[locale];
