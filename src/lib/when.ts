/** Edem writes from Benin: the studio and the server speak the same hour, wherever the server is. */
export const ZONE = "Africa/Porto-Novo";
const day = new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric" });
const full = new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

export const showDay = (d: Date | string) => day.format(new Date(d));
export const showTime = (d: Date | string) => full.format(new Date(d));
/** For <input type="datetime-local">, and back. Benin stays at UTC+1 all year. */
export const toField = (d: Date | string) => parts.format(new Date(d)).replace(" ", "T");
export const fromField = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00+01:00`) : null);
