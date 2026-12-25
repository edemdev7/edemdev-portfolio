import type { Locale } from "@/i18n/config";
import type { BodyMedia } from "./ArticleBody";

export const srcSet = (m: BodyMedia) => m.sizes.map((s) => `${s.url} ${s.width}w`).join(", ");
/** The file the header of the article will ask for as well: the picture that grows is already there. */
export const poster = (m: BodyMedia) => (m.sizes.find((s) => s.width >= 1600) ?? m.sizes.at(-1))?.url ?? m.url;
export const showDate = (iso: string, locale: Locale) => new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Porto-Novo" }).format(new Date(iso));
