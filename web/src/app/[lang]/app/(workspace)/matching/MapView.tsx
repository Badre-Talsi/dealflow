import type { Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import type { loadMatching } from "@/lib/match-data";
import { MAP_MAX } from "@/lib/match-map";
import { requireOrg } from "@/lib/session";
import { MatchMap } from "@/components/app/map/MatchMap";

/** Map of one asset. Same matches, scores and reasons as the list; the browser only receives the chosen asset. */
export async function MapView({ lang, data, assetId }: { lang: Locale; data: Awaited<ReturnType<typeof loadMatching>>; assetId?: string }) {
  const t = getModuleDictionary(lang), m = t.matching.map;
  const row = data.byAsset.find((x) => x.asset.id === assetId) ?? data.byAsset.find((x) => x.good.length > 0) ?? data.byAsset[0];
  const a = row.asset;
  const { supabase, org } = await requireOrg(lang);
  const { data: deals } = await supabase.from("deals").select("id, title, deal_value, currency, stage:deal_stages(name)").eq("org_id", org.id).eq("asset_id", a.id).order("created_at", { ascending: false }).limit(20);
  const all = [...row.good, ...row.near].sort((x, y) => y.score - x.score || Number(x.near) - Number(y.near));
  const { hidden, ...texts } = m;
  return (
    <MatchMap
      lang={lang} t={texts} hidden={hidden} canWrite={org.role !== "viewer"} cats={t.categories} strat={t.strategies}
      assets={data.assets.map(({ id, name }) => ({ id, name }))}
      asset={{ id: a.id, name: a.name, detail: `${a.reference} · ${t.categories[a.category]} · ${[a.region ?? a.city, a.country_code].filter(Boolean).join(", ")} · ${money(a.asking_price, lang)}` }}
      total={all.length}
      nodes={all.slice(0, MAP_MAX).map((p) => ({
        id: p.investor_id, name: p.investor.name, company: p.investor.company, score: p.score, near: p.near,
        status: t.relationship[p.investor.relationship_status], source: t.criteriaSource[p.source], reasons: p.reasons,
      }))}
      deals={(deals ?? []).map((d) => {
        const stage = (Array.isArray(d.stage) ? d.stage[0] : d.stage) as { name: Record<string, string> } | null;
        return { id: d.id, title: d.title, detail: `${stage?.name?.[lang] ?? stage?.name?.en ?? "—"} · ${money(d.deal_value, lang, d.currency)}` };
      })}
    />
  );
}
