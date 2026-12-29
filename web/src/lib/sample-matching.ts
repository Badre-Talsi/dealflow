import "server-only";
import { scoreMatch, type ReasonKey } from "@/lib/matching";

/**
 * One fictional property against one fictional buyer. The score and the result of every criterion come
 * from the same rules as the application, so the website can never promise something it does not do.
 */
const HOTEL = { category: "hotel", country_code: "ES", region: "Andalucía", strategies: ["value_add", "core_plus"], asking_price: 38e6, yield_pct: 6.1 };
const BUYER = {
  investor_id: "sample", categories: ["hotel", "resort"], countries: ["ES", "PT"], regions: ["Andalucía", "Illes Balears"], strategies: ["value_add"],
  min_ticket: 20e6, max_ticket: 60e6, min_yield_pct: 5.5, source: "stated_by_investor",
};
export function sampleMatch(): { score: number; reasons: { key: ReasonKey; ok: boolean }[] } {
  const m = scoreMatch(HOTEL, BUYER);
  if (!m) throw new Error("The sample buyer no longer matches the sample hotel");
  return { score: m.score, reasons: m.reasons.map(({ key, ok }) => ({ key, ok })) };
}
