import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

/**
 * Demo-request intake.
 * 1. Stores the lead in Supabase (public.demo_requests) through a validated, throttled function.
 * 2. If Resend is configured, also emails it. Server-only env vars (never exposed to the browser):
 *      RESEND_API_KEY  — from resend.com
 *      DEMO_INBOX      — the address that receives demo requests
 *      DEMO_FROM       — optional; defaults to Resend's test sender, which can only email the
 *                        address the Resend account was created with
 * 3. With DEMO_FROM on a verified domain, the visitor also receives a confirmation. Its text is fixed:
 *    nothing typed in the form is repeated, so the form cannot be used to send messages to third parties.
 * Answers 503 only when neither storage nor email is available.
 */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function store(lead: Record<string, string>): Promise<"ok" | "throttled" | "failed" | "off"> {
  if (!isSupabaseConfigured()) return "off";
  const { url, key } = supabaseEnv();
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.rpc("submit_demo_request", {
    p_name: lead.name, p_email: lead.email, p_company: lead.company, p_role: lead.role, p_lang: lead.lang,
  });
  if (!error) return "ok";
  return error.code === "DF020" ? "throttled" : "failed";
}

async function notify(lead: Record<string, string>): Promise<"ok" | "failed" | "off"> {
  const { RESEND_API_KEY, DEMO_INBOX } = process.env;
  if (!RESEND_API_KEY || !DEMO_INBOX) return "off";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.DEMO_FROM || "Lacrion <onboarding@resend.dev>",
      to: [DEMO_INBOX],
      reply_to: lead.email,
      subject: `Nueva solicitud de demo — ${lead.company}`,
      text: [
        `Nombre: ${lead.name}`, `Email: ${lead.email}`, `Empresa: ${lead.company}`, `Perfil: ${lead.role || "—"}`, `Idioma: ${lead.lang}`,
        "", "Responde directamente a este correo para contestar a la persona.",
      ].join("\n"),
    }),
  }).catch(() => null);
  return res?.ok ? "ok" : "failed";
}

async function confirm(lead: Record<string, string>): Promise<void> {
  const { RESEND_API_KEY, DEMO_FROM, DEMO_INBOX } = process.env;
  if (!RESEND_API_KEY || !DEMO_FROM) return;
  const es = lead.lang === "es";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: DEMO_FROM,
      to: [lead.email],
      ...(DEMO_INBOX ? { reply_to: DEMO_INBOX } : {}),
      subject: es ? "Hemos recibido tu solicitud de demo" : "We have received your demo request",
      text: (es
        ? ["Hola:", "", "Hemos recibido tu solicitud de demo de Lacrion. Te escribiremos en un día laborable para acordar la hora.", "", "Son treinta minutos sobre tu forma de trabajar. Puedes venir con un caso ficticio: no necesitamos datos reales.", "", "Si no has pedido esta demo, ignora este mensaje.", "", "Lacrion"]
        : ["Hello,", "", "We have received your Lacrion demo request. We will write to you within one working day to agree a time.", "", "It takes thirty minutes and covers how you work. You can bring a fictional case: we do not need real data.", "", "If you did not request this demo, please ignore this message.", "", "Lacrion"]).join("\n"),
    }),
  }).catch(() => null);
  if (!res?.ok) console.error("demo confirmation not sent", res?.status ?? "network");
}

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
    email: clean(body.email, 200).toLowerCase(),
    company: clean(body.company, 160),
    role: clean(body.role, 80),
    lang: clean(body.lang, 2) === "en" ? "en" : "es",
  };
  if (!lead.name || !lead.company || !EMAIL_RE.test(lead.email)) {
    return NextResponse.json({ error: "invalid_fields" }, { status: 422 });
  }

  const stored = await store(lead);
  if (stored === "throttled") return NextResponse.json({ ok: true }); // already received recently
  const [emailed] = await Promise.all([notify(lead), stored === "ok" ? confirm(lead) : undefined]);
  if (emailed === "failed") console.error("demo notification not sent");
  if (stored === "ok" || emailed === "ok") return NextResponse.json({ ok: true });
  if (stored === "off" && emailed === "off") return NextResponse.json({ error: "not_configured" }, { status: 503 });
  return NextResponse.json({ error: "delivery_failed" }, { status: 502 });
}
