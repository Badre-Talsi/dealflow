import { money, pct } from "@/lib/format";
import type { MatchReason } from "@/lib/matching";

/** One plain-language sentence per reason, with the real values on both sides. */
export function explain(r: MatchReason, lang: string, cats: Record<string, string>, strat: Record<string, string> = {}): string {
  const es = lang === "es";
  const list = (xs: string[] = [], map?: Record<string, string>) => {
    const v = xs.map((x) => map?.[x] ?? x);
    return v.length > 1 ? `${v.slice(0, -1).join(", ")} ${es ? "o" : "or"} ${v[v.length - 1]}` : v.join("");
  };
  const m = (v: number | null | undefined) => money(v ?? null, lang);
  const range = r.min != null && r.max != null ? `${m(r.min)} – ${m(r.max)}` : r.min != null ? (es ? `desde ${m(r.min)}` : `from ${m(r.min)}`) : (es ? `hasta ${m(r.max)}` : `up to ${m(r.max)}`);
  switch (r.key) {
    case "category":
      return es ? `Busca activos de tipo ${list(r.want, cats).toLowerCase()}, y este es ${(cats[r.have ?? ""] ?? r.have ?? "").toLowerCase()}.` : `Looks for ${list(r.want, cats).toLowerCase()}; this asset is ${(cats[r.have ?? ""] ?? r.have ?? "").toLowerCase()}.`;
    case "open_criteria":
      return es ? "No ha limitado el tipo de activo: encaje más débil." : "No asset-type limit recorded: weaker fit.";
    case "country":
      return es ? `Invierte en ${list(r.want)}; el activo está en ${r.have}.` : `Invests in ${list(r.want)}; the asset is in ${r.have}.`;
    case "region":
      return r.ok
        ? (es ? `Prefiere ${list(r.want)}, y el activo está en ${r.have}.` : `Prefers ${list(r.want)}, which matches ${r.have}.`)
        : (es ? `Prefiere ${list(r.want)}; el activo está en ${r.have}.` : `Prefers ${list(r.want)}; the asset is in ${r.have}.`);
    case "strategy": {
      const have = (r.have ?? "").split(",").filter(Boolean);
      return r.ok
        ? (es ? `Busca estrategia ${list(r.want, strat).toLowerCase()}, y el activo encaja como ${list(have, strat).toLowerCase()}.` : `Seeks ${list(r.want, strat).toLowerCase()}; the asset fits as ${list(have, strat).toLowerCase()}.`)
        : (es ? `Busca estrategia ${list(r.want, strat).toLowerCase()}, pero el activo es ${list(have, strat).toLowerCase()}.` : `Seeks ${list(r.want, strat).toLowerCase()}, but the asset is ${list(have, strat).toLowerCase()}.`);
    }
    case "ticket":
      return es ? `Su ticket es ${range} y el precio pedido (${m(r.price)}) está dentro.` : `Ticket ${range}; the asking price (${m(r.price)}) fits.`;
    case "ticket_near": {
      const g = Math.abs(r.gapPct ?? 0);
      return (r.gapPct ?? 0) > 0
        ? (es ? `El precio (${m(r.price)}) supera en un ${g} % su ticket máximo (${m(r.max)}).` : `The price (${m(r.price)}) is ${g}% above their maximum ticket (${m(r.max)}).`)
        : (es ? `El precio (${m(r.price)}) queda un ${g} % por debajo de su ticket mínimo (${m(r.min)}).` : `The price (${m(r.price)}) is ${g}% below their minimum ticket (${m(r.min)}).`);
    }
    case "yield":
      return r.ok
        ? (es ? `Pide una rentabilidad de al menos ${pct(r.min, lang)} y el activo da ${pct(r.price, lang)}.` : `Requires at least ${pct(r.min, lang)} yield; the asset gives ${pct(r.price, lang)}.`)
        : (es ? `Pide al menos ${pct(r.min, lang)} de rentabilidad y el activo da ${pct(r.price, lang)}.` : `Requires ${pct(r.min, lang)} yield; the asset gives ${pct(r.price, lang)}.`);
    case "price_unknown":
      return es ? "El activo no tiene precio: no se puede comprobar su ticket." : "The asset has no price, so the ticket cannot be checked.";
  }
}
