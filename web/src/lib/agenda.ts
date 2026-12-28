/**
 * What needs attention today. Pure function, so the rules can be read and tested on their own.
 * A sold or withdrawn asset never asks for a renewal. A draft or paused one still warns when its mandate
 * is about to expire, but a missing mandate is only reported for assets already on the market.
 */
export type AgendaAsset = { id: string; name: string; status: string };
export type AgendaMandate = { id: string; reference: string; end_date: string | null; asset_id: string };
export type AgendaItem = { key: string; kind: "expired" | "soon" | "later" | "missing"; assetId: string; asset: string; reference?: string; end?: string; days?: number };

const ON_MARKET = new Set(["active", "under_offer"]);
const CLOSED = new Set(["sold", "withdrawn"]);
const RANK = { expired: 0, soon: 1, missing: 2, later: 3 } as const;

/** Calendar day in Spain, as YYYY-MM-DD. The screen's date and its day counts both come from here, so they always agree. */
export const todayInSpain = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

export function buildAgenda(assets: AgendaAsset[], mandates: AgendaMandate[], today: string): AgendaItem[] {
  const items: AgendaItem[] = [];
  for (const a of assets) {
    if (CLOSED.has(a.status)) continue;
    const own = mandates.filter((m) => m.asset_id === a.id);
    if (own.length === 0) { if (ON_MARKET.has(a.status)) items.push({ key: a.id, kind: "missing", assetId: a.id, asset: a.name }); continue; }
    // The mandate that lasts longest decides: an old one that was renewed is not a problem. No end date means it does not expire.
    if (own.some((m) => !m.end_date)) continue;
    const last = own.reduce((x, y) => (y.end_date! > x.end_date! ? y : x));
    const days = Math.round((Date.parse(last.end_date!) - Date.parse(today)) / 86_400_000);
    if (days > 60) continue;
    items.push({ key: last.id, kind: days < 0 ? "expired" : days <= 30 ? "soon" : "later", assetId: a.id, asset: a.name, reference: last.reference, end: last.end_date!, days });
  }
  return items.sort((x, y) => RANK[x.kind] - RANK[y.kind] || (x.days ?? 0) - (y.days ?? 0) || x.asset.localeCompare(y.asset));
}

/** Mandates that have not expired yet (the last day still counts). */
export const countInForce = (mandates: AgendaMandate[], today: string) => mandates.filter((m) => !m.end_date || m.end_date >= today).length;
