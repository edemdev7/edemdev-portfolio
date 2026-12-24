import type { Locale } from "@/i18n/config";

export type CvFile = { locale: Locale; file: string; pages: number; sizeKb: number; updated: string } | { locale: Locale; file: null };

/** Drop a PDF into public/cv and fill its line here. `file: null` shows an empty slot. */
export const cvFiles: CvFile[] = [
  { locale: "fr", file: "/cv/Edem-KPOMACHI-CV-FR.pdf", pages: 2, sizeKb: 78, updated: "2026-12" },
  { locale: "en", file: "/cv/Edem-KPOMACHI-Resume-EN.pdf", pages: 2, sizeKb: 77, updated: "2026-12" },
];

type Ready = Extract<CvFile, { file: string }>;
/** CV in the visitor's language, or the first one available. */
export const cvFor = (locale: Locale): Ready => {
  const ready = cvFiles.filter((c): c is Ready => c.file !== null);
  return ready.find((c) => c.locale === locale) ?? ready[0]!;
};
