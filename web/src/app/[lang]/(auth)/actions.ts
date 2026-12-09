"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "@/lib/safe-next";
import { hasLocale, type Locale } from "@/i18n/config";

export type AuthState = { error?: string; message?: string } | null;
type ErrKey = "invalid" | "notConfirmed" | "weak" | "exists" | "rate" | "generic" | "notConfigured";

const str = (fd: FormData, k: string, max = 320) => String(fd.get(k) ?? "").trim().slice(0, max);
const lang = (l: string): Locale => (hasLocale(l) ? l : "en");

function mapError(code?: string, status?: number): ErrKey {
  if (code === "invalid_credentials") return "invalid";
  if (code === "email_not_confirmed") return "notConfirmed";
  if (code === "weak_password") return "weak";
  if (code === "user_already_exists" || code === "email_exists") return "exists";
  if (status === 429 || code?.startsWith("over_")) return "rate";
  return "generic";
}

export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signIn(l: string, _prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(fd, "email"), password: String(fd.get("password") ?? "") });
  if (error) return { error: mapError(error.code, error.status) };
  redirect(safeNext(fd.get("next"), `/${lang(l)}/app`));
}

export async function signUp(l: string, _prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return { error: "weak" };
  const locale = lang(l);
  const next = safeNext(fd.get("next"), `/${locale}/app`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: str(fd, "email"),
    password,
    options: {
      data: { full_name: str(fd, "full_name", 120), locale },
      emailRedirectTo: `${await siteUrl()}/api/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: mapError(error.code, error.status) };
  if (data.session) redirect(next); // email confirmation disabled
  return { message: "checkEmail" }; // same answer whether or not the email exists (no account enumeration)
}

export async function requestPasswordReset(l: string, _prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(str(fd, "email"), {
    redirectTo: `${await siteUrl()}/api/auth/callback?next=${encodeURIComponent(`/${lang(l)}/update-password`)}`,
  });
  if (error && mapError(error.code, error.status) === "rate") return { error: "rate" };
  return { message: "sent" }; // never reveal whether the account exists
}

export async function updatePassword(l: string, _prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return { error: "weak" };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: mapError(error.code, error.status) };
  redirect(`/${lang(l)}/app`);
}

export async function signOut(l: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(`/${lang(l)}/login`);
}
