import type { Locale } from "@/i18n/config";

export const monthIndex = (ym: string) => { const [y, m] = ym.split("-").map(Number); return y! * 12 + m! - 1; };
export const nowMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
export const monthsBetween = (start: string, end: string | null) => monthIndex(end ?? nowMonth()) - monthIndex(start) + 1;

export const formatMonth = (ym: string, locale: Locale) => {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y!, m! - 1, 1)));
};

export const formatDuration = (months: number, locale: Locale) => {
  const y = Math.floor(months / 12), m = months % 12;
  const years = y ? (locale === "fr" ? `${y} an${y > 1 ? "s" : ""}` : `${y} year${y > 1 ? "s" : ""}`) : "";
  const rest = m ? (locale === "fr" ? `${m} mois` : `${m} month${m > 1 ? "s" : ""}`) : "";
  return [years, rest].filter(Boolean).join(locale === "fr" ? " et " : " and ");
};
