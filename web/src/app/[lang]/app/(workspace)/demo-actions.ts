"use server";
import { refresh } from "next/cache";
import { requireOrg } from "@/lib/session";
import { hasLocale, type Locale } from "@/i18n/config";

/**
 * Demo data for sales presentations. Everything is clearly fictional:
 * asset references start with DEMO-, investors carry the DEMO_SOURCE marker and
 * every record says so in its notes. Only organisation admins may load or remove it;
 * the database policies enforce the same rule on every insert and delete.
 */
const DEMO_SOURCE = "dealflow-demo";
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

type Txt = { es: string; en: string };
const pick = (l: Locale, t: Txt) => t[l];

const ASSETS = [
  { ref: "DEMO-H01", name: { es: "Hotel Ejemplo Costa del Sol", en: "Sample Hotel Costa del Sol" }, category: "hotel", type: { es: "Hotel urbano-playa 4★", en: "4★ beach hotel" }, region: "Andalucía", city: "Málaga", units: 112, sqm: 8400, price: 38_000_000, yld: 6.1, occ: 78 },
  { ref: "DEMO-R02", name: { es: "Resort Ejemplo Algarve", en: "Sample Resort Algarve" }, category: "resort", type: { es: "Resort 5★ con golf", en: "5★ golf resort" }, region: "Algarve", city: "Lagoa", units: 186, sqm: 21000, price: 54_000_000, yld: 5.4, occ: 71, country: "PT" },
  { ref: "DEMO-O03", name: { es: "Oficinas Ejemplo Castellana", en: "Sample Offices Castellana" }, category: "office", type: { es: "Edificio de oficinas prime", en: "Prime office building" }, region: "Madrid", city: "Madrid", units: null, sqm: 12500, price: 71_000_000, yld: 4.6, occ: 92 },
  { ref: "DEMO-L04", name: { es: "Nave Logística Ejemplo Valencia", en: "Sample Logistics Valencia" }, category: "industrial", type: { es: "Logística última milla", en: "Last-mile logistics" }, region: "Comunitat Valenciana", city: "Valencia", units: null, sqm: 24000, price: 29_000_000, yld: 5.9, occ: 100 },
  { ref: "DEMO-H05", name: { es: "Hotel Ejemplo Ibiza", en: "Sample Hotel Ibiza" }, category: "hotel", type: { es: "Hotel boutique 5★", en: "5★ boutique hotel" }, region: "Illes Balears", city: "Ibiza", units: 64, sqm: 6200, price: 112_000_000, yld: 4.2, occ: 69 },
  { ref: "DEMO-H06", name: { es: "Hotel Ejemplo Sevilla Centro", en: "Sample Hotel Seville Centre" }, category: "hotel", type: { es: "Hotel urbano 3★ para reposicionar", en: "3★ city hotel, repositioning" }, region: "Andalucía", city: "Sevilla", units: 58, sqm: 3900, price: 16_000_000, yld: 7.2, occ: 74 },
] as const;

const INVESTORS = [
  { name: { es: "Family office ejemplo · Madrid", en: "Sample family office · Madrid" }, type: "family_office", country: "ES", rel: "engaged", cats: ["hotel", "resort"], ctry: ["ES", "PT"], strat: ["value_add", "core_plus"], min: 20_000_000, max: 60_000_000 },
  { name: { es: "Operador hotelero ejemplo · Lisboa", en: "Sample hotel operator · Lisbon" }, type: "hotel_operator", country: "PT", rel: "contacted", cats: ["hotel", "resort"], ctry: ["ES", "PT"], strat: ["core_plus", "value_add"], min: 10_000_000, max: 40_000_000 },
  { name: { es: "Private equity ejemplo · Londres", en: "Sample private equity · London" }, type: "private_equity", country: "GB", rel: "prospect", cats: ["hotel", "office"], ctry: ["ES", "PT", "FR"], strat: ["opportunistic", "value_add"], min: 50_000_000, max: 150_000_000 },
  { name: { es: "SOCIMI ejemplo · Barcelona", en: "Sample REIT · Barcelona" }, type: "reit", country: "ES", rel: "active", cats: ["office", "industrial"], ctry: ["ES"], strat: ["core", "core_plus"], min: 15_000_000, max: 80_000_000 },
  { name: { es: "Fondo logístico ejemplo · París", en: "Sample logistics fund · Paris" }, type: "fund", country: "FR", rel: "contacted", cats: ["industrial"], ctry: ["ES", "FR", "PT"], strat: ["core_plus"], min: 20_000_000, max: 70_000_000 },
  { name: { es: "Inversor privado ejemplo · Dubái", en: "Sample private investor · Dubai" }, type: "hnwi", country: "AE", rel: "prospect", cats: ["hotel", "resort"], ctry: ["ES"], strat: ["core"], min: 30_000_000, max: 120_000_000 },
] as const;

// Investment strategy of each demo asset (same order as ASSETS).
const ASSET_STRATEGIES = [["value_add", "core_plus"], ["core_plus"], ["core"], ["core_plus"], ["core"], ["value_add", "opportunistic"]];

// Optional preferences per demo investor (same order as INVESTORS), to show region and yield reasons.
const DEMO_PREFS: Record<number, { regions?: string[]; yield?: number }> = {
  0: { regions: ["Andalucía", "Illes Balears"], yield: 5.5 },
  1: { regions: ["Algarve", "Andalucía"] },
  3: { yield: 4.5 },
  4: { yield: 5.5 },
};

// [asset index, stage position (1..13 are open stages), title]
const DEALS: [number, number, Txt][] = [
  [0, 4, { es: "Venta Hotel Ejemplo Costa del Sol", en: "Sale of Sample Hotel Costa del Sol" }],
  [1, 3, { es: "Venta Resort Ejemplo Algarve", en: "Sale of Sample Resort Algarve" }],
  [2, 6, { es: "Venta Oficinas Ejemplo Castellana", en: "Sale of Sample Offices Castellana" }],
  [3, 8, { es: "Venta Nave Ejemplo Valencia", en: "Sale of Sample Logistics Valencia" }],
  [4, 10, { es: "Venta Hotel Ejemplo Ibiza", en: "Sale of Sample Hotel Ibiza" }],
];

export type DemoState = { ok?: "loaded" | "cleared" | "exists"; error?: "forbidden" | "generic" } | null;

export async function loadDemoData(l: string, _p: DemoState): Promise<DemoState> {
  const lang: Locale = hasLocale(l) ? l : "en";
  const { supabase, org, isAdmin } = await requireOrg(lang);
  if (!isAdmin) return { error: "forbidden" };
  const note = lang === "es" ? "Datos ficticios de demostración." : "Fictional demo data.";

  const { count } = await supabase.from("assets").select("id", { count: "exact", head: true }).eq("org_id", org.id).like("reference", "DEMO-%");
  if (count) return { ok: "exists" };

  const assetRows = ASSETS.map((a, i) => ({
    org_id: org.id, reference: a.ref, name: pick(lang, a.name), category: a.category, property_type: pick(lang, a.type),
    status: "active", country_code: "country" in a ? a.country : "ES", region: a.region, city: a.city, units: a.units,
    surface_sqm: a.sqm, currency: "EUR", asking_price: a.price, value_source: "seller", yield_pct: a.yld, occupancy_pct: a.occ,
    internal_notes: note, strategies: ASSET_STRATEGIES[i] as string[] | undefined,
  }));
  let { data: assets, error: aErr } = await supabase.from("assets").insert(assetRows).select("id, reference");
  // Falls back while migration 0006 (assets.strategies) is not applied.
  if (aErr?.code === "PGRST204" || aErr?.code === "42703") ({ data: assets, error: aErr } = await supabase.from("assets").insert(assetRows.map(({ strategies: _s, ...r }) => r)).select("id, reference"));
  if (aErr || !assets) return { error: "generic" };
  const idOf = (ref: string) => assets.find((x) => x.reference === ref)!.id as string;

  const conf = await supabase.from("asset_confidential").insert(ASSETS.map((a, i) => ({
    org_id: org.id, asset_id: idOf(a.ref),
    owner_name: lang === "es" ? `Propietario Ficticio ${i + 1} S.L.` : `Fictional Owner ${i + 1} Ltd`,
    exact_address: lang === "es" ? `Calle Ficticia ${10 + i}, ${a.city}` : `${10 + i} Fictional Street, ${a.city}`,
  })));
  if (conf.error) return { error: "generic" };

  // One blind sheet left as a draft that mentions the town, so the check has something to say in a meeting.
  // Its failure is ignored: before migration 0008 the table does not exist and the rest of the data still loads.
  await supabase.from("blind_sheets").insert({
    org_id: org.id, asset_id: idOf(ASSETS[0].ref), lang, contact: lang === "es" ? "Laura Ejemplo" : "Laura Sample",
    summary: lang === "es"
      ? "Hotel vacacional de cuatro estrellas a pie de playa, abierto todo el año y con gestión propia. Se vende el inmueble con el negocio en marcha. Buena conexión con el aeropuerto de Málaga."
      : "Four-star beachfront holiday hotel, open all year and run by its owner. The property is sold with the business running. Good connection to Málaga airport.",
    highlights: lang === "es"
      ? ["Terraza y piscina renovadas en los últimos años", "Margen de mejora en restauración y eventos", "Venta libre de contrato de gestión"]
      : ["Terrace and pool renovated in recent years", "Room to improve food and events", "Sold free of any management contract"],
  });

  const ends = [20, 45, 150, 210];
  const mand = await supabase.from("mandates").insert(ASSETS.slice(0, 4).map((a, i) => ({
    org_id: org.id, asset_id: idOf(a.ref), reference: `DEMO-M0${i + 1}`,
    client_name: lang === "es" ? `Propietario Ficticio ${i + 1} S.L.` : `Fictional Owner ${i + 1} Ltd`,
    intermediary_name: org.name, mandate_type: "sell_side", exclusivity: i === 2 ? "non_exclusive" : "exclusive",
    start_date: day(-120), end_date: day(ends[i]), commission: { type: "pct", value: 2 + (i % 2) * 0.5 },
    signature_status: "signed", internal_notes: note,
  })));
  if (mand.error) return { error: "generic" };

  const { data: invs, error: iErr } = await supabase.from("investors").insert(INVESTORS.map((v) => ({
    org_id: org.id, name: pick(lang, v.name), investor_type: v.type, country_code: v.country,
    relationship_status: v.rel, source: DEMO_SOURCE, internal_notes: note,
  }))).select("id, name");
  if (iErr || !invs) return { error: "generic" };
  const crit = await supabase.from("investor_criteria").insert(INVESTORS.map((v, i) => ({
    org_id: org.id, investor_id: invs.find((x) => x.name === pick(lang, v.name))!.id,
    categories: v.cats, countries: v.ctry, strategies: v.strat, min_ticket: v.min, max_ticket: v.max,
    regions: DEMO_PREFS[i]?.regions ?? [], min_yield_pct: DEMO_PREFS[i]?.yield ?? null,
    source: i % 3 === 2 ? "inferred_by_user" : "stated_by_investor", evidence: note, confirmed_at: day(-30 - i * 7),
  })));
  if (crit.error) return { error: "generic" };

  const { data: stages } = await supabase.from("deal_stages").select("id, position").eq("org_id", org.id).eq("kind", "open");
  const stageAt = (p: number) => (stages ?? []).find((s) => s.position === p)?.id ?? (stages ?? [])[0]?.id;
  if (stages?.length) {
    const deals = await supabase.from("deals").insert(DEALS.map(([ai, pos, title], i) => ({
      org_id: org.id, asset_id: idOf(ASSETS[ai].ref), stage_id: stageAt(pos), title: pick(lang, title),
      deal_value: ASSETS[ai].price, commission_pct: 2 + (i % 2) * 0.5, expected_close: day(60 + i * 30),
    })));
    if (deals.error) return { error: "generic" };
  }
  refresh();
  return { ok: "loaded" };
}

export async function clearDemoData(l: string, _p: DemoState): Promise<DemoState> {
  const lang: Locale = hasLocale(l) ? l : "en";
  const { supabase, org, isAdmin } = await requireOrg(lang);
  if (!isAdmin) return { error: "forbidden" };
  // Deals, mandates and the confidential layer cascade from their asset.
  const a = await supabase.from("assets").delete().eq("org_id", org.id).like("reference", "DEMO-%");
  const i = await supabase.from("investors").delete().eq("org_id", org.id).eq("source", DEMO_SOURCE);
  if (a.error || i.error) return { error: "generic" };
  refresh();
  return { ok: "cleared" };
}
