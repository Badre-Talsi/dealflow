import "server-only";
import { requireOrg } from "@/lib/session";
import type { Locale } from "@/i18n/config";
import type { ShareSheet } from "@/lib/share-sheet";
import { findLeaks, type Finding } from "@/lib/blind-check";

export type BlindSheet = {
  id: string; code: string; lang: Locale; summary: string; highlights: string[]; contact: string;
  status: "draft" | "approved"; facts: ShareSheet | null; approved_at: string | null; updated_at: string;
};
const COLUMNS = "id, code, lang, summary, highlights, contact, status, facts, approved_at, updated_at";

/** Null while there is no sheet; `ready` is false until migration 0008 has been run. */
export async function loadBlindSheet(lang: Locale, assetId: string): Promise<{ ready: boolean; sheet: BlindSheet | null }> {
  const { supabase, org } = await requireOrg(lang);
  const { data, error } = await supabase.from("blind_sheets").select(COLUMNS).eq("asset_id", assetId).eq("org_id", org.id).maybeSingle();
  return { ready: !error, sheet: (data as BlindSheet | null) ?? null };
}

/**
 * Compares a text with what the asset hides. It reads with the permissions of the person asking: someone
 * who may not see the owner is told so by `full: false`, and the administrator's check covers the rest.
 * Only words the person has typed are returned, never the confidential value.
 */
export async function checkBlindText(lang: Locale, assetId: string, text: string, contact: string): Promise<{ findings: Finding[]; full: boolean }> {
  const { supabase, org, isAdmin, userId } = await requireOrg(lang);
  const [{ data: a }, conf, { data: mandates }, { data: mine }] = await Promise.all([
    supabase.from("assets").select("name, reference, city, units, surface_sqm, asking_price").eq("id", assetId).eq("org_id", org.id).maybeSingle(),
    supabase.from("asset_confidential").select("owner_name, seller_name, exact_address").eq("asset_id", assetId).maybeSingle(),
    supabase.from("mandates").select("reference, client_name").eq("asset_id", assetId).eq("org_id", org.id),
    supabase.from("asset_assignments").select("user_id").eq("asset_id", assetId).eq("user_id", userId).maybeSingle(),
  ]);
  if (!a || conf.error) throw new Error("Could not check the sheet");
  return {
    full: isAdmin || Boolean(mine),
    findings: findLeaks(text, contact, {
      owner: conf.data?.owner_name, seller: conf.data?.seller_name, address: conf.data?.exact_address, name: a.name, city: a.city,
      references: [a.reference, ...(mandates ?? []).map((m) => m.reference)], clients: (mandates ?? []).map((m) => m.client_name).filter(Boolean),
      figures: [a.units, a.surface_sqm, a.asking_price].map(Number).filter((n) => Number.isFinite(n) && n > 0),
    }),
  };
}

export const sheetText = (s: { summary: string; highlights: string[] }) => [s.summary, ...s.highlights].join("\n");

/** The asset has changed since the approval, so the approved figures no longer describe it. */
export const isStale = (approved: ShareSheet | null, now: ShareSheet) =>
  !approved || JSON.stringify([approved.title, approved.strategies, approved.figures.map((f) => [f.key, f.value])]) !== JSON.stringify([now.title, now.strategies, now.figures.map((f) => [f.key, f.value])]);
