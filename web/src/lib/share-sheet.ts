import "server-only";
import { requireOrg } from "@/lib/session";
import type { Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { knownRegion } from "@/lib/share-regions";

/**
 * The only source of the shareable view. It asks the database for these columns and no others, and
 * returns finished text: figures leave this function as bands, never as the exact number.
 * Not included on purpose: name, reference, city, address, occupancy, property type (free text),
 * notes, owner, seller, mandates, investors, deals and documents. Do not widen without a decision.
 */
const COLUMNS = "category, country_code, region, strategies, asking_price, currency, yield_pct, units, surface_sqm";

export type ShareSheet = {
  title: string; category: string; place: string; strategies: string[];
  figures: { key: "price" | "yield" | "units" | "surface"; value: string }[];
};

const STEPS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 7.5, 10];
/** Band that contains the value: 38 → 35–40, 112 → 100–150, 8400 → 7500–10000. */
export function band(v: number): [number, number] {
  const mag = 10 ** Math.floor(Math.log10(v));
  const i = STEPS.findLastIndex((s) => s <= v / mag + 1e-9);
  const from = Math.min(i, STEPS.length - 2);
  return [STEPS[from] * mag, STEPS[from + 1] * mag];
}

export async function loadShareSheet(lang: Locale, id: string): Promise<ShareSheet | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { supabase, org } = await requireOrg(lang);
  const { data: a } = await supabase.from("assets").select(COLUMNS).eq("id", id).eq("org_id", org.id).maybeSingle();
  if (!a) return null;

  const t = getModuleDictionary(lang), locale = lang === "es" ? "es-ES" : "en-GB";
  const n = (v: unknown) => (v === null || v === undefined || !Number.isFinite(Number(v)) || Number(v) <= 0 ? null : Number(v));
  /** Values under the floor are not split into bands: a band of one unit would be the exact figure. */
  const banded = (v: number | null, floor: number, fmt: Intl.NumberFormat) => {
    if (v === null) return null;
    if (v < floor) return `${t.share.under} ${fmt.format(floor)}`;
    const [lo, hi] = band(v);
    return fmt.formatRange(lo, hi).replace(/(\d)\s*[-–]\s*(?=\D?\d)/, "$1 – ");
  };
  const price = n(a.asking_price), yld = n(a.yield_pct);
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: "always" });
  const surface = banded(n(a.surface_sqm), 100, num);
  const values: [ShareSheet["figures"][number]["key"], string | null][] = [
    ["price", banded(price, 100_000, new Intl.NumberFormat(locale, { style: "currency", currency: a.currency, notation: price && price >= 1e6 ? "compact" : "standard", minimumFractionDigits: 0, maximumFractionDigits: price && price >= 1e6 ? 1 : 0 }))],
    ["yield", yld === null ? null : `${Math.floor(yld)} – ${Math.floor(yld) + 1} %`],
    ["units", banded(n(a.units), 10, num)],
    ["surface", surface && `${surface} m²`],
  ];

  const country = new Intl.DisplayNames([locale], { type: "region" }).of(a.country_code) ?? a.country_code;
  const place = [knownRegion(a.country_code, a.region), country].filter(Boolean).join(", ");
  const category = t.categories[a.category as string] ?? t.categories.other;
  return {
    category, place, title: t.share.title(category, place),
    strategies: ((a.strategies ?? []) as string[]).map((s) => t.strategies[s]).filter(Boolean),
    figures: values.flatMap(([key, value]) => (value ? [{ key, value }] : [])),
  };
}
