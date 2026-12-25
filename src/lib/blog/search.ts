import "server-only";
import { sql, type SQL } from "drizzle-orm";

const CONFIG = { fr: "french", en: "english" } as const;
/** unaccent() turns these into quotes or backslashes, which would break the vector's own notation. */
const clean = (s: string) => s.replace(/[\u0149\u02b9\u02bb-\u02bd\u02c8\u2018\u2019\u201b\u2032\u2216\ufe68\uff07\uff3c\\'\0]/g, " ");

/**
 * Words are kept twice, always without accents: reduced from the accented spelling, then from the bare one. So « déployé »,
 * « deployer » and « déploiement » find each other, however the visitor types them.
 */
export function searchVector(locale: "fr" | "en", text: string, weight: "A" | "B" | "C"): SQL {
  const config = CONFIG[locale], words = clean(text).slice(0, 400_000);
  return sql`setweight(unaccent(to_tsvector(${config}::regconfig, ${words})::text)::tsvector || to_tsvector(${config}::regconfig, unaccent(${words})), ${weight}::"char")`;
}
/** The matching question, for the public search. */
export function searchQuery(locale: "fr" | "en", text: string): SQL {
  const config = CONFIG[locale], words = clean(text).slice(0, 200);
  // While a word is being typed, its beginning is enough.
  const last = words.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z0-9]+/g)?.map((w) => `${w}:*`).join(" & ") ?? "";
  return sql`(unaccent(websearch_to_tsquery(${config}::regconfig, ${words})::text)::tsquery || websearch_to_tsquery(${config}::regconfig, unaccent(${words})) || to_tsquery('simple', ${last}))`;
}
