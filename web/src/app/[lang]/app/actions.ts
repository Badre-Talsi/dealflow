"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE } from "@/lib/session";
import { sendEmail } from "@/lib/email";
import { hasLocale } from "@/i18n/config";
import { siteUrl } from "../(auth)/actions";

export type FormState = { error?: string; ok?: boolean; link?: string } | null;
const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const L = (l: string) => (hasLocale(l) ? l : "en");
const ROLES = ["admin", "member", "viewer"] as const;
const COUNTRIES = ["ES", "PT", "FR", "GB", "AE", "IT", "DE", "AD", "MA", "US"];

async function setOrgCookie(orgId: string) {
  (await cookies()).set(ORG_COOKIE, orgId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export async function createOrganization(l: string, _p: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name", 120);
  const slug = str(fd, "slug", 63).toLowerCase();
  const country = COUNTRIES.includes(str(fd, "country")) ? str(fd, "country") : "ES";
  const locale = hasLocale(str(fd, "locale")) ? str(fd, "locale") : L(l);
  if (name.length < 2 || !/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug)) return { error: "invalid" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_organization", { p_name: name, p_slug: slug, p_country: country, p_locale: locale });
  if (error) return { error: error.code === "23505" ? "taken" : "generic" };
  await setOrgCookie(data as string);
  redirect(`/${L(l)}/app`);
}

export async function switchOrganization(l: string, fd: FormData) {
  const orgId = str(fd, "org_id", 40);
  const supabase = await createClient();
  const { data } = await supabase.from("my_organizations").select("id").eq("id", orgId).maybeSingle();
  if (data) await setOrgCookie(orgId); // only orgs the user belongs to (RLS)
  redirect(`/${L(l)}/app`);
}

export async function inviteMember(l: string, orgId: string, orgName: string, _p: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 320).toLowerCase();
  const role = ROLES.find((r) => r === str(fd, "role")) ?? "member";
  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("create_invitation", { p_org: orgId, p_email: email, p_role: role });
  if (error) {
    const map: Record<string, string> = { DF003: "limit", "23505": "member", "22023": "invalid", "42501": "forbidden" };
    return { error: map[error.code] ?? "generic" };
  }
  const link = `${await siteUrl()}/${L(l)}/invite/${token}`;
  const es = L(l) === "es";
  const sent = await sendEmail({
    to: email,
    subject: es ? `Invitación a ${orgName} en Dealflow` : `Invitation to ${orgName} on Dealflow`,
    text: es
      ? `Te han invitado a unirte a ${orgName} en Dealflow.\n\nAcepta la invitación (válida 7 días):\n${link}\n\nSi no esperabas este mensaje, ignóralo.`
      : `You have been invited to join ${orgName} on Dealflow.\n\nAccept the invitation (valid for 7 days):\n${link}\n\nIf you were not expecting this, ignore this email.`,
  });
  refresh();
  return sent ? { ok: true } : { ok: true, link };
}

export async function revokeInvitation(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", str(fd, "id", 40)); // RLS: admins only
  refresh();
}

export async function changeRole(fd: FormData) {
  const role = ["owner", ...ROLES].find((r) => r === str(fd, "role"));
  if (!role) return;
  const supabase = await createClient();
  await supabase.from("memberships").update({ role }).eq("org_id", str(fd, "org_id", 40)).eq("user_id", str(fd, "user_id", 40));
  refresh();
}

export async function removeMember(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("memberships").delete().eq("org_id", str(fd, "org_id", 40)).eq("user_id", str(fd, "user_id", 40));
  refresh();
}

export async function acceptInvitation(l: string, token: string, _p: FormState): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) return { error: "invalid" };
  await setOrgCookie(data as string);
  redirect(`/${L(l)}/app`);
}
