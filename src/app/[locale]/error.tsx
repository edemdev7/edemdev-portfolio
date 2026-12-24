"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ui } from "@/i18n/translations";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const d = ui(usePathname().startsWith("/en") ? "en" : "fr").error;
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main id="main" className="shell grid min-h-svh content-center py-40">
      <h1 className="wide text-[clamp(2.4rem,7vw,6rem)]">{d.title}</h1><p className="mt-4 text-xl">{d.text}</p>
      <button type="button" onClick={reset} className="btn btn-solid mt-8 justify-self-start">{d.retry}</button>
    </main>
  );
}
