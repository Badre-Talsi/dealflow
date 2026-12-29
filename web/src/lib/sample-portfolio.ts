/**
 * Fictional portfolio of the public site: six properties, their income, debt and next dates.
 * Pure numbers, no text, so the same sums run on the server and in the visitor's sliders.
 * Amounts in millions of euros, rates in %. Dates are days from today, so the page never goes stale.
 */
export type AssetId = "H01" | "R02" | "O03" | "L04" | "H05" | "V06";
type Plan = { income: number; costs: number; debt: number; rate: number; yieldMin: number; yieldMax: number; hotel?: true; works: number; lift: number };
type Item = { id: AssetId; owner: number; at: [lon: number, lat: number]; plan: Plan; next: number[] };

/** Points placed on purpose in parks, squares or beaches, so they never single out somebody's building. */
export const PORTFOLIO: Item[] = [
  { id: "H01", owner: 1, at: [-4.41297, 36.72267], next: [22, 278], plan: { income: 9.4, costs: 7.08, debt: 19, rate: 4.6, yieldMin: 5.8, yieldMax: 6.6, hotel: true, works: 3, lift: 15 } },
  { id: "R02", owner: 2, at: [-7.93297, 37.01229], next: [887], plan: { income: 11.2, costs: 7.74, debt: 24, rate: 4.1, yieldMin: 6, yieldMax: 6.8, hotel: true, works: 4, lift: 14 } },
  { id: "O03", owner: 3, at: [-3.68925, 40.42484], next: [64, 1160], plan: { income: 4.35, costs: 0.87, debt: 30, rate: 3.6, yieldMin: 4.6, yieldMax: 5.2, works: 2.5, lift: 8 } },
  { id: "L04", owner: 4, at: [-1.00792, 41.62843], next: [309, 675], plan: { income: 1.9, costs: 0.22, debt: 12, rate: 3.8, yieldMin: 5.5, yieldMax: 6.2, works: 0.8, lift: 6 } },
  { id: "H05", owner: 1, at: [1.42358, 38.91687], next: [1466], plan: { income: 18.9, costs: 13.3, debt: 45, rate: 3.9, yieldMin: 4.7, yieldMax: 5.4, hotel: true, works: 9, lift: 16 } },
  { id: "V06", owner: 5, at: [-0.36729, 39.47493], next: [1831], plan: { income: 1.1, costs: 0.27, debt: 6, rate: 3.5, yieldMin: 4.3, yieldMax: 4.9, works: 0.7, lift: 9 } },
];

/** Centre and radius (km) of the region shown to the market. Always the same circle, whatever the property. */
export const REGION: [lon: number, lat: number, km: number] = [2.75, 39.35, 175];

export type Stress = { rent: number; rate: number; yields: number };
const CALM: Stress = { rent: 0, rate: 0, yields: 0 };

/** Value, debt and yearly result of every property and of the whole. Hotel costs fall half as much as their income. */
export function snapshot({ rent, rate, yields }: Stress = CALM) {
  const rows = PORTFOLIO.map(({ id, plan: p }) => {
    const k = p.hotel ? rent / 100 : 0;
    const net = p.income * (1 - k) - p.costs * (1 - k / 2);
    return { id, net, value: net > 0 ? (net / ((p.yieldMin + p.yieldMax) / 2 + yields)) * 100 : 0, debt: p.debt, interest: (p.debt * (p.rate + rate)) / 100 };
  });
  const sum = (k: "net" | "value" | "debt" | "interest") => rows.reduce((s, r) => s + r[k], 0);
  return { rows, value: sum("value"), debt: sum("debt"), net: sum("net"), interest: sum("interest") };
}

/** What the owner would have in five years on each path, if things go as assumed. No tax and no repayment of the loan. */
export function paths(id: AssetId) {
  const p = PORTFOLIO.find((x) => x.id === id)!.plan;
  const net = p.income - p.costs, y = (p.yieldMin + p.yieldMax) / 200, value = net / y;
  const YEARS = 5, GROWTH = 1.02, OTHER = 1.03 ** YEARS, SALE_COST = 0.025, LTV = 0.55, NEW_RATE = 3.9;
  const keep = (debt: number, rate: number, lift = 0) => {
    let cash = 0;
    for (let t = 1; t <= YEARS; t++) cash += net * GROWTH ** (t - 1) * (t > 1 ? 1 + lift / 100 : 1) - (debt * rate) / 100;
    return cash + (net * GROWTH ** YEARS * (1 + lift / 100)) / y - debt;
  };
  const loan = value * LTV;
  return {
    min: net / (p.yieldMax / 100), max: net / (p.yieldMin / 100),
    keep: keep(p.debt, p.rate),
    improve: keep(p.debt, p.rate, p.lift) - p.works,
    refinance: keep(loan, NEW_RATE) + (loan - p.debt) * OTHER,
    sell: (value * (1 - SALE_COST) - p.debt) * OTHER,
  };
}

/** 2: something expires within 30 days. 1: within a year. 0: nothing close. */
export const urgency = (next: number[]) => (next[0] <= 30 ? 2 : next[0] <= 365 ? 1 : 0);

const tag = (lang: string) => (lang === "es" ? "es-ES" : "en-GB");
export const dec = (n: number, lang: string, digits = 1) => n.toLocaleString(tag(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const millions = (n: number, lang: string, digits = 1) => (lang === "es" ? `${dec(n, lang, digits)}\u00a0M€` : `${n < 0 ? "-" : ""}€${dec(Math.abs(n), lang, digits)}M`);
