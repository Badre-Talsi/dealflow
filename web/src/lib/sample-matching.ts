import "server-only";
import { money } from "@/lib/format";
import { explain } from "@/lib/match-explain";
import { rankAll, type MatchCriteria } from "@/lib/matching";
import { getModuleDictionary } from "@/i18n/modules";
import type { Locale } from "@/i18n/config";

/**
 * Fictional portfolio for the public site. Scores and reasons come from the same rules as the
 * application, so the website can never promise a different result for the same case.
 */
type Txt = { es: string; en: string };
const ASSETS = [
  { id: "h1", name: { es: "Hotel Ejemplo Costa del Sol", en: "Sample Hotel Costa del Sol" }, category: "hotel", country_code: "ES", region: "Andalucía", strategies: ["value_add", "core_plus"], asking_price: 38e6, yield_pct: 6.1 },
  { id: "o1", name: { es: "Oficinas Ejemplo Castellana", en: "Sample Offices Castellana" }, category: "office", country_code: "ES", region: "Madrid", strategies: ["core", "core_plus"], asking_price: 71e6, yield_pct: 4.9 },
  { id: "h2", name: { es: "Hotel Ejemplo Ibiza", en: "Sample Hotel Ibiza" }, category: "hotel", country_code: "ES", region: "Illes Balears", strategies: ["core_plus"], asking_price: 112e6, yield_pct: 5 },
];
const crit = (investor_id: string, categories: string[], countries: string[], strategies: string[], min: number, max: number, extra: Partial<MatchCriteria> = {}): MatchCriteria =>
  ({ investor_id, categories, countries, strategies, min_ticket: min * 1e6, max_ticket: max * 1e6, min_yield_pct: null, source: "stated_by_investor", ...extra });
const INVESTORS: { name: Txt; when: Txt; c: MatchCriteria }[] = [
  { name: { es: "Family office ejemplo, Madrid", en: "Sample family office, Madrid" }, when: { es: "Declarado por el inversor, oct. 2026", en: "Stated by the investor, Oct 2026" }, c: crit("a", ["hotel", "resort"], ["ES", "PT"], ["value_add", "core_plus"], 20, 60, { regions: ["Andalucía", "Illes Balears"], min_yield_pct: 5.5 }) },
  { name: { es: "Operador hotelero ejemplo, Lisboa", en: "Sample hotel operator, Lisbon" }, when: { es: "Declarado por el inversor, ago. 2026", en: "Stated by the investor, Aug 2026" }, c: crit("b", ["hotel", "resort"], ["ES", "PT"], ["core_plus", "value_add"], 10, 40, { regions: ["Algarve", "Andalucía"] }) },
  { name: { es: "Private equity ejemplo, Londres", en: "Sample private equity, London" }, when: { es: "Inferido por el usuario", en: "Inferred by the user" }, c: crit("c", ["hotel", "office"], ["ES", "PT", "FR"], ["value_add", "core_plus"], 60, 200, { min_yield_pct: 6 }) },
  { name: { es: "Gestora ejemplo, París", en: "Sample asset manager, Paris" }, when: { es: "Declarado por el inversor, nov. 2026", en: "Stated by the investor, Nov 2026" }, c: crit("d", ["office", "industrial"], ["ES", "FR"], ["core", "core_plus"], 25, 100, { regions: ["Madrid"], min_yield_pct: 4.5 }) },
  { name: { es: "Socimi ejemplo, Barcelona", en: "Sample REIT, Barcelona" }, when: { es: "Declarado por el inversor, sep. 2026", en: "Stated by the investor, Sep 2026" }, c: crit("e", ["hotel", "office", "residential_portfolio"], ["ES"], ["core"], 15, 80, { min_yield_pct: 4.5 }) },
  { name: { es: "Inversor privado ejemplo, Dubái", en: "Sample private investor, Dubai" }, when: { es: "Declarado por el inversor, dic. 2026", en: "Stated by the investor, Dec 2026" }, c: crit("f", ["hotel"], ["ES"], ["core_plus"], 80, 150, { regions: ["Illes Balears"], min_yield_pct: 4 }) },
];

export type SampleAsset = { id: string; name: string; price: string; matches: { name: string; score: number; near: boolean; source: string; reasons: { ok: boolean; text: string }[] }[] };

export function sampleMatching(lang: Locale): SampleAsset[] {
  const m = getModuleDictionary(lang);
  const countries = new Intl.DisplayNames([lang], { type: "region" });
  const country = (c?: string | null) => (c ? countries.of(c) ?? c : "");
  return ASSETS.map((a) => {
    const { good, near } = rankAll(a, INVESTORS.map((i) => i.c));
    return {
      id: a.id, name: a.name[lang], price: money(a.asking_price, lang),
      matches: [...good, ...near].slice(0, 3).map((x) => {
        const inv = INVESTORS.find((i) => i.c.investor_id === x.investor_id)!;
        return {
          name: inv.name[lang], score: x.score, near: x.near, source: inv.when[lang],
          reasons: x.reasons.map((r) => ({ ok: r.ok, text: explain(r.key === "country" ? { ...r, want: r.want?.map(country), have: country(r.have) } : r, lang, m.categories, m.strategies) })),
        };
      }),
    };
  });
}
