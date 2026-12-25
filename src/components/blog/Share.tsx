"use client";
import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";

/** Ordinary links: no script of these networks is loaded, so they learn nothing before a click. */
export function Share({ url, title, locale }: { url: string; title: string; locale: Locale }) {
  const d = ui(locale).blog, u = encodeURIComponent(url), t = encodeURIComponent(title);
  const [copied, setCopied] = useState(false), [system, setSystem] = useState(false);
  useEffect(() => { setSystem(!!navigator.share && window.matchMedia("(pointer: coarse)").matches); }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const box = Object.assign(document.createElement("textarea"), { value: url }); // no clipboard outside https
      document.body.append(box); box.select(); document.execCommand("copy"); box.remove();
    }
    setCopied(true); window.setTimeout(() => setCopied(false), 2400);
  };
  const to = [["WhatsApp", `https://wa.me/?text=${t}%20${u}`], ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`], ["X", `https://x.com/intent/post?text=${t}&url=${u}`], ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`]] as const;
  return (
    <div className="art-share" role="group" aria-label={d.share}>
      {system && <button type="button" data-share="system" onClick={() => void navigator.share({ title, url }).catch(() => {})}><Share2 size={18} aria-hidden />{d.share}</button>}
      <button type="button" data-share="copy" onClick={() => void copy()}>{copied ? <Check size={18} aria-hidden /> : <Link2 size={18} aria-hidden />}<span aria-live="polite">{copied ? d.copied : d.copy}</span></button>
      {to.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" data-share={name.toLowerCase()} aria-label={`${d.shareOn} ${name}`}>{name}</a>)}
      <a href={`mailto:?subject=${t}&body=${u}`} data-share="email" aria-label={d.shareMail}>Email</a>
    </div>
  );
}
