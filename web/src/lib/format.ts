/** Display helpers (locale-aware). */
export function money(v: number | string | null | undefined, lang: string, currency = "EUR") {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  const compact = Math.abs(n) >= 1_000_000;
  return new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-GB", {
    style: "currency", currency, notation: compact ? "compact" : "standard",
    // Both limits are explicit: without the minimum, the server writes "5,0 M €" and the browser "5 M €".
    minimumFractionDigits: compact ? 1 : 0, maximumFractionDigits: compact ? 1 : 0,
  }).format(n);
}
export const pct = (v: number | string | null | undefined, lang: string) =>
  v === null || v === undefined || v === "" ? "—" : `${new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-GB", { maximumFractionDigits: 2 }).format(Number(v))} %`;
export const day = (iso: string | null | undefined, lang: string) =>
  iso ? new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" }).format(new Date(iso)) : "—";

/** Human file size (KB under 1 MB, otherwise MB with one decimal). */
export const fileSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
