import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const ORG_COOKIE = "df_org";

export type OrgRole = "owner" | "admin" | "member" | "viewer";
export type MyOrg = {
  id: string; name: string; slug: string; country_code: string; default_locale: string;
  role: OrgRole; plan: string | null; subscription_status: string | null; trial_ends_at: string | null;
};

/** Verified user (JWT checked) or redirect to login. Memoised per request. */
export const requireUser = cache(async (lang: string) => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/${lang}/login`);
  return { supabase, userId: claims.sub as string, email: (claims.email as string | undefined) ?? "" };
});

/** The organization the user is working in. Membership is re-checked through RLS on every request. */
export const requireOrg = cache(async (lang: string) => {
  const ctx = await requireUser(lang);
  const { data: orgs, error } = await ctx.supabase.from("my_organizations").select("*").order("name");
  if (error) throw new Error("Could not load organizations");
  const list = (orgs ?? []) as MyOrg[];
  if (list.length === 0) redirect(`/${lang}/app/onboarding`);
  const wanted = (await cookies()).get(ORG_COOKIE)?.value;
  const org = list.find((o) => o.id === wanted) ?? list[0];
  return { ...ctx, org, orgs: list, isAdmin: org.role === "owner" || org.role === "admin" };
});

/** Whole days remaining until an ISO date (0 if past). */
export function daysUntil(iso: string): number {
  return Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000));
}
