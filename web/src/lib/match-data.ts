import "server-only";
import { cache } from "react";
import { requireOrg } from "@/lib/session";
import { rankAll, type Match, type MatchCriteria } from "@/lib/matching";

export type MAsset = { id: string; reference: string; name: string; category: string; country_code: string; region: string | null; strategies?: string[] | null; city: string | null; asking_price: number | null; yield_pct: number | null };
export type MInvestor = { id: string; name: string; company: string | null; relationship_status: string; investor_type: string | null };
export type Pair = Match & { asset: MAsset; investor: MInvestor };

/**
 * Cross every asset on the market with every investor that has criteria.
 * Runs on the server with the user's own session, so RLS limits it to their organisation.
 * Investors marked "do not contact" are never returned as recommendations.
 */
export const loadMatching = cache(async (lang: string) => {
  const { supabase, org } = await requireOrg(lang);
  const assetCols = "id, reference, name, category, country_code, region, city, asking_price, yield_pct";
  const activeAssets = async () => {
    const q = (cols: string) => supabase.from("assets").select(cols).eq("org_id", org.id).eq("status", "active").order("reference").limit(500);
    const r = await q(`${assetCols}, strategies`);
    // Falls back while migration 0006 (assets.strategies) is not applied.
    return r.error?.code === "42703" ? q(assetCols) : r;
  };
  const [{ data: assets }, { data: investors }, { data: criteria }] = await Promise.all([
    activeAssets(),
    supabase.from("investors").select("id, name, company, relationship_status, investor_type").eq("org_id", org.id).limit(5000),
    supabase.from("investor_criteria").select("investor_id, categories, countries, regions, strategies, min_ticket, max_ticket, min_yield_pct, source").eq("org_id", org.id).limit(10000),
  ]);
  const inv = new Map((investors ?? []).map((i) => [i.id, i as MInvestor]));
  const crit = (criteria ?? []) as MatchCriteria[];
  const withCriteria = new Set(crit.map((c) => c.investor_id));
  const usable = crit.filter((c) => inv.get(c.investor_id)?.relationship_status !== "do_not_contact");
  const blocked = [...withCriteria].filter((id) => inv.get(id)?.relationship_status === "do_not_contact").length;

  const byAsset = ((assets ?? []) as unknown as MAsset[]).map((a) => {
    const { good, near } = rankAll(a as unknown as MAsset, usable);
    const wrap = (m: Match): Pair => ({ ...m, asset: a as unknown as MAsset, investor: inv.get(m.investor_id)! });
    return { asset: a as unknown as MAsset, good: good.filter((m) => inv.has(m.investor_id)).map(wrap), near: near.filter((m) => inv.has(m.investor_id)).map(wrap) };
  });
  const pairs = byAsset.flatMap((x) => x.good);
  const nearPairs = byAsset.flatMap((x) => x.near);
  return {
    assets: (assets ?? []) as unknown as MAsset[], byAsset, pairs, nearPairs,
    investorsTotal: (investors ?? []).length, withCriteria: withCriteria.size, blocked,
    withoutCriteria: (investors ?? []).filter((i) => !withCriteria.has(i.id)).length,
  };
});
