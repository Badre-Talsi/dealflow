import { NextResponse } from "next/server";

/**
 * Demo-request intake. Sends the lead by email through Resend when configured.
 * Required server env vars (never exposed to the browser):
 *   RESEND_API_KEY  — from resend.com
 *   DEMO_INBOX      — the address that receives demo requests
 *   DEMO_FROM       — a sender on a domain verified in Resend, e.g. "Dealflow <hello@yourdomain>"
 * Until they are set, the endpoint answers 503 so the UI tells the visitor honestly.
 */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (clean(body.website, 200)) return NextResponse.json({ ok: true }); // honeypot: silently drop bots

  const lead = {
    name: clean(body.name, 120),
    email: clean(body.email, 200),
    company: clean(body.company, 160),
    role: clean(body.role, 80),
    lang: clean(body.lang, 5),
  };
  if (!lead.name || !lead.company || !EMAIL_RE.test(lead.email)) {
    return NextResponse.json({ error: "invalid_fields" }, { status: 422 });
  }

  const { RESEND_API_KEY, DEMO_INBOX, DEMO_FROM } = process.env;
  if (!RESEND_API_KEY || !DEMO_INBOX || !DEMO_FROM) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: DEMO_FROM,
      to: [DEMO_INBOX],
      reply_to: lead.email,
      subject: `Demo request — ${lead.company}`,
      text: Object.entries(lead).map(([k, v]) => `${k}: ${v}`).join("\n"),
    }),
  });
  if (!res.ok) return NextResponse.json({ error: "delivery_failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
