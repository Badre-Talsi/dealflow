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
      from: process.env.DEMO_FROM || "Dealflow <onboarding@resend.dev>",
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
  const emailed = await notify(lead);
  if (stored === "ok" || emailed === "ok") return NextResponse.json({ ok: true });
  if (stored === "off" && emailed === "off") return NextResponse.json({ error: "not_configured" }, { status: 503 });
  return NextResponse.json({ error: "delivery_failed" }, { status: 502 });
}
