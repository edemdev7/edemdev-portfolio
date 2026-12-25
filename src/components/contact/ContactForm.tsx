"use client";
import { AnimatePresence, m } from "framer-motion";
import { LoaderCircle, Mail, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { contact } from "@/data/socials";
import type { Locale } from "@/i18n/config";
import { ui } from "@/i18n/translations";
import { validateContact, type ContactField, type ContactInput, type ContactResponse, type FieldError } from "@/lib/contact";

const empty: ContactInput = { name: "", email: "", subject: "", message: "" };
type Failure = Exclude<ContactResponse, { ok: true }>["code"] | "network";

export function ContactForm({ locale }: { locale: Locale }) {
  const d = ui(locale).contact;
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<ContactField, FieldError>>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = useState<Failure | null>(null);
  const opened = useRef(0);
  const trap = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => { if (state === "sent") done.current?.focus(); }, [state]);

  const set = (key: ContactField, value: string) => { setV((p) => ({ ...p, [key]: value })); if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined })); };
  const focusFirst = (e: Partial<Record<ContactField, FieldError>>) => { const key = (Object.keys(empty) as ContactField[]).find((k) => e[k]); if (key) form.current?.querySelector<HTMLElement>(`#${key}`)?.focus(); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const found = validateContact(v);
    setErrors(found); setFailure(null);
    if (Object.keys(found).length) { focusFirst(found); return; }
    setState("sending");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, website: trap.current?.value ?? "", elapsed: Date.now() - opened.current }) });
      const data = (await res.json()) as ContactResponse;
      if (data.ok) { setV(empty); setState("sent"); return; }
      setState("idle"); setFailure(data.code);
      if (data.fields) { setErrors(data.fields); focusFirst(data.fields); }
    } catch { setState("idle"); setFailure("network"); }
  };

  const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(`${v.message}\n\n${v.name}`)}`;
  const field = (key: ContactField, label: string, extra: { type?: string; autoComplete?: string; area?: boolean }) => {
    const err = errors[key];
    const props = { id: key, name: key, value: v[key], required: true, "aria-invalid": !!err, "aria-describedby": err ? `${key}-error` : undefined, className: "field mt-2", autoComplete: extra.autoComplete };
    return (
      <div>
        <label htmlFor={key} className="font-semibold">{label}</label>
        {extra.area ? <textarea {...props} rows={7} onChange={(e) => set(key, e.target.value)} /> : <input {...props} type={extra.type ?? "text"} onChange={(e) => set(key, e.target.value)} />}
        {err && <p id={`${key}-error`} className="mt-1.5 text-[#ffb3c4]">{d.errors[err]}</p>}
      </div>
    );
  };

  if (state === "sent") return (
    <m.div ref={done} tabIndex={-1} role="status" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="overflow-hidden rounded bg-lagoon text-night">
      {/* The message leaves for the horizon. */}
      <div className="crossing" aria-hidden><i className="sun" /><i className="sea" />{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/scenes/pirogue.svg" alt="" /></div>
      <div className="p-8 sm:p-12">
      <p className="mid text-[clamp(1.4rem,2.6vw,2rem)]">{d.sent}</p>
      <button type="button" onClick={() => { opened.current = Date.now(); setState("idle"); }} className="btn mt-7 bg-night text-ink hover:bg-plum">{d.again}</button>
      </div>
    </m.div>
  );

  return (
    <form ref={form} onSubmit={submit} noValidate aria-label={d.form} className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">{field("name", d.name, { autoComplete: "name" })}{field("email", d.email, { type: "email", autoComplete: "email" })}</div>
      {field("subject", d.subject, {})}
      {field("message", d.message, { area: true })}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Website<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <AnimatePresence>
        {failure && (
          <m.div role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded border-2 border-[#ffb3c4] p-5">
            <p>{d.failures[failure]}</p>
            {failure !== "invalid" && <a href={mailto} className="link mt-2 inline-flex items-center gap-2 py-2"><Mail size={18} aria-hidden />{d.byEmail}</a>}
          </m.div>
        )}
      </AnimatePresence>
      <button type="submit" data-type="magnet" className="btn btn-solid justify-self-start" aria-disabled={state === "sending"}>
        {state === "sending" ? <><LoaderCircle size={19} className="animate-spin" aria-hidden />{d.sending}</> : <><Send size={18} aria-hidden />{d.send}</>}
      </button>
    </form>
  );
}
