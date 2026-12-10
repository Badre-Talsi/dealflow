/**
 * Transparent, rule-based investor matching. Every point awarded has a reason.
 * It only uses criteria recorded in the CRM; it never infers interest.
 */
export type MatchAsset = { category: string; country_code: string; asking_price: number | null; yield_pct: number | null };
export type MatchCriteria = {
  investor_id: string; categories: string[]; countries: string[]; min_ticket: number | null; max_ticket: number | null;
  min_yield_pct: number | null; source: string;
};
export type MatchReason = { key: "category" | "country" | "ticket" | "ticket_near" | "yield" | "price_unknown"; ok: boolean };
export type Match = { investor_id: string; score: number; reasons: MatchReason[]; source: string };

export function scoreMatch(a: MatchAsset, c: MatchCriteria): Match | null {
  const reasons: MatchReason[] = [];
  let score = 0;

  // Hard filters: an explicit category or country mismatch excludes the investor.
  if (c.categories.length) {
    if (!c.categories.includes(a.category)) return null;
    score += 35; reasons.push({ key: "category", ok: true });
  } else score += 15;
  if (c.countries.length) {
    if (!c.countries.includes(a.country_code)) return null;
    score += 25; reasons.push({ key: "country", ok: true });
  } else score += 10;

  const price = a.asking_price === null ? null : Number(a.asking_price);
  const min = c.min_ticket === null ? null : Number(c.min_ticket);
  const max = c.max_ticket === null ? null : Number(c.max_ticket);
  if (price === null) { score += 10; reasons.push({ key: "price_unknown", ok: false }); }
  else if ((min === null || price >= min) && (max === null || price <= max)) { score += 30; if (min !== null || max !== null) reasons.push({ key: "ticket", ok: true }); }
  else if ((min !== null && price >= min * 0.8 && price < min) || (max !== null && price <= max * 1.2 && price > max)) { score += 12; reasons.push({ key: "ticket_near", ok: false }); }
  else return null;

  if (c.min_yield_pct !== null && a.yield_pct !== null) {
    if (Number(a.yield_pct) >= Number(c.min_yield_pct)) { score += 10; reasons.push({ key: "yield", ok: true }); }
    else reasons.push({ key: "yield", ok: false });
  } else score += 5;

  return { investor_id: c.investor_id, score: Math.min(100, score), reasons, source: c.source };
}

/** Best match per investor, highest score first. */
export function rankMatches(a: MatchAsset, criteria: MatchCriteria[], limit = 10): Match[] {
  const best = new Map<string, Match>();
  for (const c of criteria) {
    const m = scoreMatch(a, c);
    if (m && (!best.has(m.investor_id) || best.get(m.investor_id)!.score < m.score)) best.set(m.investor_id, m);
  }
  return [...best.values()].sort((x, y) => y.score - x.score).slice(0, limit);
}
