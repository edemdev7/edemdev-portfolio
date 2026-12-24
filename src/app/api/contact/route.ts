import { NextResponse } from "next/server";
import { validateContact, type ContactInput, type ContactResponse } from "@/lib/contact";

const reply = (body: ContactResponse, status: number) => NextResponse.json(body, { status });

/** Per-instance limit: enough against simple bots. For a strict limit, use a shared store such as Upstash. */
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60_000, LIMIT = 4;
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

export async function POST(req: Request) {
  let raw: Record<string, unknown>;
  try { raw = (await req.json()) as Record<string, unknown>; } catch { return reply({ ok: false, code: "invalid" }, 400); }
  if (!raw || typeof raw !== "object") return reply({ ok: false, code: "invalid" }, 400);

  const str = (key: string) => (typeof raw[key] === "string" ? (raw[key] as string) : "");
  const input: ContactInput = { name: str("name"), email: str("email"), subject: str("subject"), message: str("message") };
  const fields = validateContact(input);
  if (Object.keys(fields).length) return reply({ ok: false, code: "invalid", fields }, 400);

  // Bots fill the hidden field, or submit faster than anyone can type.
  if (str("website") !== "" || Number(raw.elapsed) < 2500) return reply({ ok: false, code: "send_failed" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return reply({ ok: false, code: "rate" }, 429);

  const { RESEND_API_KEY: key, CONTACT_TO_EMAIL: to, CONTACT_FROM_EMAIL: from } = process.env;
  if (!key || !to || !from) return reply({ ok: false, code: "not_configured" }, 503);

  const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [to], reply_to: input.email.trim(),
        subject: `[Portfolio] ${oneLine(input.subject)}`,
        text: `De : ${oneLine(input.name)} <${input.email.trim()}>\n\n${input.message.trim()}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) { console.error("Resend refused the message", res.status, await res.text()); return reply({ ok: false, code: "send_failed" }, 502); }
    return reply({ ok: true }, 200);
  } catch (error) {
    console.error("Contact form", error);
    return reply({ ok: false, code: "send_failed" }, 502);
  }
}
