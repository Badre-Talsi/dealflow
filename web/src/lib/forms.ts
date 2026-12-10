/** Server-side FormData parsing. Never trust the browser: every value is trimmed, bounded and typed here. */
export const text = (fd: FormData, k: string, max = 200): string | null => {
  const v = String(fd.get(k) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};
export const num = (fd: FormData, k: string): number | null => {
  const raw = String(fd.get(k) ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};
export const int = (fd: FormData, k: string): number | null => {
  const n = num(fd, k);
  return n === null ? null : Math.round(n);
};
export const oneOf = <T extends string>(fd: FormData, k: string, allowed: readonly T[], fallback: T): T => {
  const v = String(fd.get(k) ?? "");
  return (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
};
export const many = <T extends string>(fd: FormData, k: string, allowed: readonly T[]): T[] =>
  fd.getAll(k).map(String).filter((v): v is T => (allowed as readonly string[]).includes(v));
export const date = (fd: FormData, k: string): string | null => {
  const v = String(fd.get(k) ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};
export const phone = (fd: FormData, k: string): string | null | "invalid" => {
  const raw = String(fd.get(k) ?? "").replace(/[\s().-]/g, "");
  if (raw === "") return null;
  const v = raw.startsWith("00") ? "+" + raw.slice(2) : raw;
  return /^\+[1-9][0-9]{6,14}$/.test(v) ? v : "invalid";
};

export type ActionState = { error?: string; ok?: boolean } | null;

/** Maps Postgres/RLS error codes to dictionary keys. */
export function dbError(code?: string): string {
  switch (code) {
    case "23505": return "duplicate";
    case "DF003": return "limit";
    case "DF002": return "readonly";
    case "42501": return "forbidden";
    default: return "generic";
  }
}

export const CATEGORIES = ["hotel", "resort", "commercial", "office", "residential_portfolio", "industrial", "land", "development", "mixed_use", "other"] as const;
export const ASSET_STATUS = ["draft", "active", "on_hold", "under_offer", "sold", "withdrawn"] as const;
export const MANDATE_TYPES = ["sell_side", "buy_side", "advisory", "introduction", "other"] as const;
export const EXCLUSIVITY = ["exclusive", "non_exclusive", "co_exclusive", "unknown"] as const;
export const SIGNATURE = ["not_signed", "pending", "signed", "expired", "cancelled"] as const;
export const INVESTOR_TYPES = ["family_office", "private_equity", "fund", "reit", "hotel_operator", "hnwi", "developer", "corporate", "other"] as const;
export const RELATIONSHIP = ["prospect", "contacted", "engaged", "active", "dormant", "do_not_contact"] as const;
export const STRATEGIES = ["core", "core_plus", "value_add", "opportunistic", "development"] as const;
export const CRITERIA_SOURCE = ["stated_by_investor", "inferred_by_user", "imported", "public_source"] as const;
export const COUNTRIES = ["ES", "PT", "FR", "IT", "GB", "DE", "AD", "MA", "AE", "US"] as const;
export const CURRENCIES = ["EUR", "USD", "GBP", "AED"] as const;
