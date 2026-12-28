/**
 * Looks for data that could identify the asset inside the text of a blind sheet. Pure function.
 * `block` findings stop the sheet from being saved; `warn` findings are for a person to judge.
 * It lowers the risk; it does not guarantee anonymity, which is why an administrator must approve.
 */
export type LeakKey = "owner" | "seller" | "address" | "name" | "reference" | "client" | "city" | "email" | "phone" | "web" | "cadastral" | "figure" | "part";
export type Finding = { key: LeakKey; found: string; level: "block" | "warn" };
export type Secrets = Partial<Record<"owner" | "seller" | "address" | "name" | "city", string | null>> & { references?: string[]; clients?: string[]; figures?: number[] };

const LEGAL = /\b(s ?l ?u?|s ?a ?u?|s ?l ?p|s ?c ?p|lda|ltda|ltd|limited|gmbh|inc|llc|plc|bv|sarl|sas|socimi)$/;
/** Words that say nothing about who or where, so they are never reported on their own. */
const COMMON = new Set("hotel hoteles resort apartamentos oficinas edificio nave logistica residencial local centro playa urbano boutique grupo inversiones inmobiliaria inmobiliarias propiedades patrimonial gestion sociedad holding capital partners invest investments properties group offices building warehouse logistics calle avenida avda plaza paseo camino carretera poligono parcela numero street road avenue square rua norte sur este oeste gran real nuevo nueva sample ejemplo propietario owner family office para con del the and".split(" "));

export const plainText = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const has = (hay: string, needle: string) => needle.length > 0 && ` ${hay} `.includes(` ${needle} `);

export function findLeaks(text: string, contact: string, s: Secrets): Finding[] {
  const all = plainText(`${text}\n${contact}`), out: Finding[] = [];
  const add = (key: LeakKey, found: string, level: Finding["level"]) => { if (!out.some((f) => f.found === found)) out.push({ key, found, level }); };
  const parts = new Set<string>();

  const phrase = (key: LeakKey, value: string | null | undefined, level: Finding["level"] = "block") => {
    if (!value) return;
    const full = plainText(value), bare = full.replace(LEGAL, "").trim();
    // A single common word ("Hotel") is not a name.
    if ((bare.length >= 3 && !COMMON.has(bare)) && has(all, bare)) return add(key, bare, level);
    bare.split(" ").filter((w) => w.length >= 4 && !COMMON.has(w) && !/^\d+$/.test(w)).forEach((w) => parts.add(w));
  };
  phrase("owner", s.owner); phrase("seller", s.seller); phrase("name", s.name);
  s.clients?.forEach((c) => phrase("client", c));
  s.references?.forEach((r) => { const v = plainText(r); if (v.length >= 3 && has(all, v)) add("reference", r, "block"); });
  if (s.address) {
    const street = plainText(s.address.split(",")[0]), bare = street.replace(/ \d+[a-z]?$/, "");
    if (bare.includes(" ") && has(all, bare)) add("address", bare, "block");
    else bare.split(" ").filter((w) => w.length >= 4 && !COMMON.has(w)).forEach((w) => parts.add(w));
  }
  if (s.city && has(all, plainText(s.city))) add("city", s.city, "warn");
  for (const w of parts) if (has(all, w) && !out.some((f) => plainText(f.found).split(" ").includes(w))) add("part", w, "warn");

  for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) add("email", m[0], "warn");
  for (const m of text.matchAll(/\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|es|net|org|pt|eu|fr)\b/gi)) if (!out.some((f) => f.found.includes(m[0]))) add("web", m[0], "warn");
  for (const m of text.matchAll(/\b[0-9A-Z]{14}(?:[0-9A-Z]{6})?\b/g)) if (/\d{4}/.test(m[0]) && /[A-Z]/.test(m[0])) add("cadastral", m[0], "block");
  for (const m of text.matchAll(/(?:\+|00)?\d[\d ().-]{7,}\d/g)) { const d = m[0].replace(/\D/g, ""); if (d.length >= 9 && d.length <= 15 && !/^\d{1,3}([.,]\d{3})+$/.test(m[0])) add("phone", m[0].trim(), "warn"); }

  // Exact figures: the sheet shows ranges, so the exact number in the text would undo them.
  const exact = new Set((s.figures ?? []).filter((n) => n >= 10).flatMap((n) => (n >= 1e6 ? [n, n / 1e6] : [n])).map((n) => String(Math.round(n * 100) / 100)));
  for (const m of text.matchAll(/\d+(?:[.,]\d+)*/g)) {
    const n = /^\d{1,3}([.,]\d{3})+$/.test(m[0]) ? m[0].replace(/[.,]/g, "") : String(Number(m[0].replace(",", ".")));
    if (exact.has(n)) add("figure", m[0], "warn");
  }
  return out;
}
