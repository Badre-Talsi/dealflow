/**
 * Transparent, rule-based investor matching. Every point awarded has a reason,
 * and every reason carries the actual values so it can be explained in plain words.
 * It only uses criteria recorded in the CRM; it never infers interest.
 */
export type MatchAsset = {
  category: string; country_code: string; region?: string | null; strategies?: string[] | null;
  asking_price: number | string | null; yield_pct: number | string | null;
};
export type MatchCriteria = {
  investor_id: string; categories: string[]; countries: string[]; regions?: string[] | null; strategies?: string[] | null;
  min_ticket: number | string | null; max_ticket: number | string | null;
  min_yield_pct: number | string | null; source: string;
};
export type ReasonKey = "category" | "country" | "region" | "strategy" | "ticket" | "ticket_near" | "yield" | "price_unknown" | "open_criteria";
export type MatchReason = {
  key: ReasonKey; ok: boolean;
  /** Values used for the explanation (investor side and asset side). */
  want?: string[]; have?: string | null; min?: number | null; max?: number | null; price?: number | null; gapPct?: number;
};
export type Match = { investor_id: string; score: number; reasons: MatchReason[]; source: string; near: boolean };

const num = (v: number | string | null | undefined) => (v === null || v === undefined || v === "" ? null : Number(v));
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/**
 * Score one investor criterion against one asset (0–100), or null if it is excluded.
 * Points: type 30, country 20, region 5, strategy 10, ticket 25, yield 10 (= 100).
 * Hard filters: explicit asset type or country mismatch, ticket more than 50 % away.
 * A ticket 20–50 % away, or no strategy in common, is returned as a "near" match so the user can see it.
 */
export function scoreMatch(a: MatchAsset, c: MatchCriteria): Match | null {
  const reasons: MatchReason[] = [];
  let score = 0;

  if (c.categories.length) {
    if (!c.categories.includes(a.category)) return null;
    score += 30; reasons.push({ key: "category", ok: true, want: c.categories, have: a.category });
  } else { score += 12; reasons.push({ key: "open_criteria", ok: true }); }

  if (c.countries.length) {
    if (!c.countries.includes(a.country_code)) return null;
    score += 20; reasons.push({ key: "country", ok: true, want: c.countries, have: a.country_code });
  } else score += 8;

  const regions = (c.regions ?? []).filter(Boolean);
  if (regions.length && a.region) {
    const hit = regions.some((r) => norm(r) === norm(a.region!));
    if (hit) score += 5;
    reasons.push({ key: "region", ok: hit, want: regions, have: a.region });
  } else score += 2;

  let near = false;
  const want = (c.strategies ?? []).filter(Boolean), has = (a.strategies ?? []).filter(Boolean);
  if (want.length && has.length) {
    const common = has.filter((s) => want.includes(s));
    if (common.length) { score += 10; reasons.push({ key: "strategy", ok: true, want, have: common.join(",") }); }
    else { near = true; reasons.push({ key: "strategy", ok: false, want, have: has.join(",") }); }
  } else score += 4;

  const price = num(a.asking_price), min = num(c.min_ticket), max = num(c.max_ticket);
  if (price === null) { score += 8; reasons.push({ key: "price_unknown", ok: false }); }
  else if ((min === null || price >= min) && (max === null || price <= max)) {
    score += 25;
    if (min !== null || max !== null) reasons.push({ key: "ticket", ok: true, min, max, price });
  } else {
    const gap = min !== null && price < min ? (min - price) / min : max !== null && max > 0 ? (price - max) / max : 1;
    if (gap > 0.5) return null;
    if (gap > 0.2) near = true;
    else score += 10;
    reasons.push({ key: "ticket_near", ok: false, min, max, price, gapPct: Math.round(gap * 100) * (min !== null && price < min ? -1 : 1) });
  }

  const minY = num(c.min_yield_pct), y = num(a.yield_pct);
  if (minY !== null && y !== null) {
    if (y >= minY) { score += 10; reasons.push({ key: "yield", ok: true, min: minY, price: y }); }
    else reasons.push({ key: "yield", ok: false, min: minY, price: y });
  } else score += 5;

  return { investor_id: c.investor_id, score: Math.min(100, score), reasons, source: c.source, near };
}

/** Best match per investor, highest score first. Near matches are kept apart. */
export function rankMatches(a: MatchAsset, criteria: MatchCriteria[], limit = 10): Match[] {
  return rankAll(a, criteria).good.slice(0, limit);
}

export function rankAll(a: MatchAsset, criteria: MatchCriteria[]) {
  const best = new Map<string, Match>();
  for (const c of criteria) {
    const m = scoreMatch(a, c);
    if (!m) continue;
    const prev = best.get(m.investor_id);
    if (!prev || (prev.near && !m.near) || (prev.near === m.near && prev.score < m.score)) best.set(m.investor_id, m);
  }
  const all = [...best.values()].sort((x, y) => y.score - x.score);
  return { good: all.filter((m) => !m.near), near: all.filter((m) => m.near) };
}
