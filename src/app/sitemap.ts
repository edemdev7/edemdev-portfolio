import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { projects } from "@/data/projects";
import { sections } from "@/data/sections";
import { locales } from "@/i18n/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...sections.map((s) => s.path), ...projects.map((p) => `/projects/${p.slug}`)];
  return paths.flatMap((path) => locales.map((l) => ({
    url: `${site.url}/${l}${path}`,
    alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site.url}/${x}${path}`])) },
  })));
}
