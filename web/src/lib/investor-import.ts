/**
 * Investor import: column mapping and value normalisation.
 * Pure functions shared by the browser (preview) and the server (authoritative re-check).
 * Accepts Spanish or English headers and values written the way people write them
 * in spreadsheets ("20 M€", "Value-add", "España", "family office").
 */
import { CATEGORIES, INVESTOR_TYPES, RELATIONSHIP, STRATEGIES } from "@/lib/forms";

export const MAX_IMPORT_ROWS = 2000;

export type Field =
  | "name" | "company" | "investor_type" | "country_code" | "email" | "phone" | "contact_person" | "website"
  | "relationship" | "contact_source" | "notes"
  | "categories" | "countries" | "regions" | "min_ticket" | "max_ticket" | "strategies" | "min_yield" | "criteria_source" | "evidence";

export const key = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();

const HEADERS: Record<Field, string[]> = {
  name: ["nombre", "inversor", "nombre inversor", "name", "investor", "investor name"],
  company: ["empresa", "sociedad", "compania", "company", "firm"],
  investor_type: ["tipo", "tipo inversor", "tipo de inversor", "type", "investor type"],
  country_code: ["pais", "pais inversor", "country", "investor country"],
  email: ["email", "e mail", "correo", "correo electronico", "mail"],
  phone: ["telefono", "movil", "phone", "mobile", "tel"],
  contact_person: ["contacto", "persona contacto", "persona de contacto", "contact", "contact person"],
  website: ["web", "website", "pagina web", "url"],
  relationship: ["relacion", "estado", "estado relacion", "relationship", "status"],
  contact_source: ["origen contacto", "fuente", "como lo conocimos", "contact source", "lead source"],
  notes: ["notas", "comentarios", "observaciones", "notes", "comments"],
  categories: ["tipos activo", "tipos de activo", "tipo activo", "tipo de activo", "activos", "asset types", "asset type", "categories"],
  countries: ["paises objetivo", "paises inversion", "paises de inversion", "donde invierte", "target countries", "countries"],
  regions: ["regiones", "regiones preferidas", "zonas", "regions", "preferred regions"],
  min_ticket: ["ticket min", "ticket minimo", "ticket minimo eur", "min ticket", "minimum ticket"],
  max_ticket: ["ticket max", "ticket maximo", "ticket maximo eur", "max ticket", "maximum ticket"],
  strategies: ["estrategias", "estrategia", "strategies", "strategy"],
  min_yield: ["rentabilidad min", "rentabilidad minima", "yield min", "min yield", "minimum yield"],
  criteria_source: ["origen criterio", "origen del criterio", "origen", "criteria source", "source of criteria"],
  evidence: ["evidencia", "evidence", "prueba"],
};

/** Header row → column index per field. Unknown columns are reported, not guessed. */
export function mapHeaders(header: string[]) {
  const map: Partial<Record<Field, number>> = {};
  const unknown: string[] = [];
  header.forEach((h, i) => {
    const k = key(String(h ?? ""));
    if (!k) return;
    const f = (Object.keys(HEADERS) as Field[]).find((field) => HEADERS[field].includes(k));
    if (f && map[f] === undefined) map[f] = i;
    else if (!f) unknown.push(String(h));
  });
  return { map, unknown };
}

// ---------- value dictionaries (normalised keys) ----------
const CAT: [string[], (typeof CATEGORIES)[number]][] = [
  [["hotel", "hoteles", "hotels", "hotelero", "hospitality"], "hotel"],
  [["resort", "resorts"], "resort"],
  [["retail", "comercial", "commercial", "locales", "local comercial", "centro comercial"], "commercial"],
  [["oficina", "oficinas", "office", "offices"], "office"],
  [["residencial", "cartera residencial", "residential", "residential portfolio", "viviendas", "btr"], "residential_portfolio"],
  [["industrial", "logistica", "logistics", "nave", "naves", "industrial logistics"], "industrial"],
  [["suelo", "suelos", "solar", "solares", "land"], "land"],
  [["promocion", "desarrollo", "development", "obra nueva"], "development"],
  [["uso mixto", "mixto", "mixed use", "mixed"], "mixed_use"],
  [["otro", "otros", "other"], "other"],
];
const STRAT: [string[], (typeof STRATEGIES)[number]][] = [
  [["core"], "core"],
  [["core+", "core plus", "coreplus", "core_plus"], "core_plus"],
  [["value add", "valueadd", "value added", "valor anadido"], "value_add"],
  [["oportunista", "opportunistic", "oportunistico"], "opportunistic"],
  [["desarrollo", "development", "promocion"], "development"],
];
const TYPE: [string[], (typeof INVESTOR_TYPES)[number]][] = [
  [["family office", "familyoffice", "fo"], "family_office"],
  [["private equity", "pe", "capital riesgo"], "private_equity"],
  [["fondo", "fondos", "fund", "investment fund", "fondo de inversion"], "fund"],
  [["socimi", "reit"], "reit"],
  [["operador hotelero", "operador", "hotel operator", "operator", "cadena hotelera"], "hotel_operator"],
  [["hnwi", "uhnwi", "inversor privado", "particular", "patrimonio privado", "private investor"], "hnwi"],
  [["promotor", "promotora", "developer"], "developer"],
  [["corporativo", "corporate", "empresa", "sociedad"], "corporate"],
  [["otro", "other"], "other"],
];
const REL: [string[], (typeof RELATIONSHIP)[number]][] = [
  [["prospecto", "prospect", "nuevo", "lead"], "prospect"],
  [["contactado", "contacted"], "contacted"],
  [["en conversacion", "conversacion", "negociacion", "engaged", "in discussion"], "engaged"],
  [["activo", "active", "cliente", "client"], "active"],
  [["inactivo", "dormido", "dormant", "inactive"], "dormant"],
  [["no contactar", "do not contact", "baja", "no molestar"], "do_not_contact"],
];
const SRC: [string[], "stated_by_investor" | "inferred_by_user" | "public_source" | "imported"][] = [
  [["declarado", "declarado por el inversor", "inversor", "stated", "stated by investor", "investor"], "stated_by_investor"],
  [["inferido", "inferido por nosotros", "nosotros", "inferred", "inferred by us", "estimado"], "inferred_by_user"],
  [["fuente publica", "publico", "public", "public source", "prensa"], "public_source"],
  [["importado", "imported"], "imported"],
];
const COUNTRY: Record<string, string> = {
  espana: "ES", spain: "ES", portugal: "PT", francia: "FR", france: "FR", italia: "IT", italy: "IT",
  "reino unido": "GB", uk: "GB", "united kingdom": "GB", inglaterra: "GB", alemania: "DE", germany: "DE", andorra: "AD",
  marruecos: "MA", morocco: "MA", "emiratos": "AE", "emiratos arabes unidos": "AE", eau: "AE", uae: "AE", "united arab emirates": "AE", dubai: "AE",
  "estados unidos": "US", eeuu: "US", usa: "US", "united states": "US", suiza: "CH", switzerland: "CH", belgica: "BE", belgium: "BE",
  "paises bajos": "NL", holanda: "NL", netherlands: "NL", irlanda: "IE", ireland: "IE", luxemburgo: "LU", luxembourg: "LU",
  mexico: "MX", qatar: "QA", catar: "QA", "arabia saudi": "SA", "saudi arabia": "SA", israel: "IL", grecia: "GR", greece: "GR",
};

const pick = <T,>(table: [string[], T][], raw: string): T | null => {
  const k = key(raw);
  return table.find(([alias]) => alias.includes(k))?.[1] ?? null;
};
export const country = (raw: string): string | null => {
  const k = key(raw);
  if (!k) return null;
  if (/^[a-z]{2}$/.test(k)) return k.toUpperCase();
  return COUNTRY[k] ?? null;
};
const splitList = (raw: string) => String(raw ?? "").split(/[;,/|\n]+/).map((s) => s.trim()).filter(Boolean);

/** "20 M€", "20.000.000", "1,5M", "20 millones", 20000000 → number (or NaN if unreadable). */
export function amount(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
  let s = key(String(raw)).replace(/\s+/g, "");
  if (!s) return null;
  s = s.replace(/(de)?eur(os)?$|e$/, "");
  let mult = 1;
  const suf = /(millones|millon|million|mill|mm|m|k|mil)$/.exec(s);
  if (suf) { mult = ["k", "mil"].includes(suf[1]) ? 1e3 : 1e6; s = s.slice(0, -suf[1].length); }
  const orig = String(raw).replace(/[^\d.,]/g, "");
  let n: string = orig;
  const lastDot = orig.lastIndexOf("."), lastComma = orig.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) n = lastComma > lastDot ? orig.replace(/\./g, "").replace(",", ".") : orig.replace(/,/g, "");
  else if (lastComma >= 0) n = /^\d{1,3}(,\d{3})+$/.test(orig) ? orig.replace(/,/g, "") : orig.replace(",", ".");
  else if (lastDot >= 0) n = /^\d{1,3}(\.\d{3})+$/.test(orig) ? orig.replace(/\./g, "") : orig;
  const v = Number(n) * mult;
  return n && Number.isFinite(v) ? v : NaN;
}

export type CleanRow = {
  investor: {
    name: string; company: string | null; investor_type: string; country_code: string | null; email: string | null;
    phone_e164: string | null; contact_person: string | null; website: string | null; relationship_status: string;
    source: string | null; internal_notes: string | null;
  };
  criteria: null | {
    categories: string[]; countries: string[]; regions: string[]; strategies: string[];
    min_ticket: number | null; max_ticket: number | null; min_yield_pct: number | null; source: string; evidence: string | null;
  };
};
export type RowIssue = { field: Field; code: "required" | "email" | "phone" | "number" | "tickets" | "yield" | "unknown_value"; value?: string };
export type RowResult = { line: number; label: string | null; row: CleanRow | null; errors: RowIssue[]; warnings: RowIssue[] };

const str = (v: unknown, max: number) => {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
  const t = s.trim().slice(0, max);
  return t === "" ? null : t;
};

/** Validate and normalise one spreadsheet row. `line` is the 1-based row number in the sheet. */
export function normalizeRow(cells: unknown[], map: Partial<Record<Field, number>>, line: number, fileName = ""): RowResult {
  const get = (f: Field) => (map[f] === undefined ? undefined : cells[map[f]!]);
  const errors: RowIssue[] = [], warnings: RowIssue[] = [];

  const name = str(get("name"), 160);
  if (!name) errors.push({ field: "name", code: "required" });

  const email = str(get("email"), 320)?.toLowerCase() ?? null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push({ field: "email", code: "email", value: email });

  let phone: string | null = null;
  const rawPhone = str(get("phone"), 40);
  if (rawPhone) {
    let p = rawPhone.replace(/[\s().-]/g, "");
    if (p.startsWith("00")) p = "+" + p.slice(2);
    if (/^[6789]\d{8}$/.test(p)) p = "+34" + p; // Spanish number written without prefix
    if (/^\+[1-9]\d{6,14}$/.test(p)) phone = p; else errors.push({ field: "phone", code: "phone", value: rawPhone });
  }

  const listOf = <T,>(f: Field, table: [string[], T][]) => {
    const out: T[] = [];
    for (const v of splitList(String(get(f) ?? ""))) {
      const hit = pick(table, v);
      if (hit === null) warnings.push({ field: f, code: "unknown_value", value: v });
      else if (!out.includes(hit)) out.push(hit);
    }
    return out;
  };
  const one = <T,>(f: Field, table: [string[], T][], fallback: T) => {
    const raw = str(get(f), 80);
    if (!raw) return fallback;
    const hit = pick(table, raw);
    if (hit === null) { warnings.push({ field: f, code: "unknown_value", value: raw }); return fallback; }
    return hit;
  };

  const investorType = one("investor_type", TYPE, "other" as string);
  const relationship = one("relationship", REL, "prospect" as string);
  const rawCountry = str(get("country_code"), 60);
  const cc = rawCountry ? country(rawCountry) : null;
  if (rawCountry && !cc) warnings.push({ field: "country_code", code: "unknown_value", value: rawCountry });

  const categories = listOf("categories", CAT);
  const strategies = listOf("strategies", STRAT);
  const countries: string[] = [];
  for (const v of splitList(String(get("countries") ?? ""))) {
    const c = country(v);
    if (!c) warnings.push({ field: "countries", code: "unknown_value", value: v });
    else if (!countries.includes(c)) countries.push(c);
  }
  const regions = splitList(String(get("regions") ?? "")).map((r) => r.slice(0, 60)).slice(0, 12);

  const num = (f: Field) => {
    const v = amount(get(f));
    if (Number.isNaN(v) || (v !== null && v < 0)) { errors.push({ field: f, code: "number", value: String(get(f)) }); return null; }
    return v;
  };
  const minT = num("min_ticket"), maxT = num("max_ticket");
  if (minT !== null && maxT !== null && maxT < minT) errors.push({ field: "max_ticket", code: "tickets" });
  let minY = (() => {
    const raw = get("min_yield");
    if (raw === null || raw === undefined || raw === "") return null;
    const v = typeof raw === "number" ? raw : Number(String(raw).replace("%", "").replace(",", ".").trim());
    return Number.isFinite(v) ? v : NaN;
  })();
  if (minY !== null && !Number.isNaN(minY) && minY > 0 && minY < 1 && typeof get("min_yield") === "number") minY = minY * 100; // Excel percent cell (0.055)
  if (Number.isNaN(minY) || (minY !== null && (minY < 0 || minY > 100))) { errors.push({ field: "min_yield", code: "yield", value: String(get("min_yield")) }); minY = null; }

  const hasCriteria = categories.length || countries.length || regions.length || strategies.length || minT !== null || maxT !== null || minY !== null;
  const criteriaSource = one("criteria_source", SRC, "imported" as string);

  const row: CleanRow | null = errors.length ? null : {
    investor: {
      name: name!, company: str(get("company"), 160), investor_type: investorType, country_code: cc, email, phone_e164: phone,
      contact_person: str(get("contact_person"), 160), website: str(get("website"), 200), relationship_status: relationship,
      source: str(get("contact_source"), 160) ?? (fileName ? `Importación: ${fileName}`.slice(0, 160) : null),
      internal_notes: str(get("notes"), 4000),
    },
    criteria: hasCriteria ? {
      categories, countries, regions, strategies, min_ticket: minT, max_ticket: maxT, min_yield_pct: minY,
      source: criteriaSource, evidence: str(get("evidence"), 300) ?? (fileName ? `Importado de ${fileName}`.slice(0, 300) : null),
    } : null,
  };
  return { line, label: name ?? str(get("company"), 160), row, errors, warnings };
}

/** Duplicate key: email if present, otherwise name + company. */
export const dupKey = (r: { name: string; company: string | null; email: string | null }) =>
  r.email ? `e:${r.email.toLowerCase()}` : `n:${key(r.name)}|${key(r.company ?? "")}`;

/** Whole sheet → per-row results, with duplicates inside the file marked. */
export function normalizeSheet(rows: unknown[][], fileName = "") {
  const header = (rows[0] ?? []).map((h) => String(h ?? ""));
  const { map, unknown } = mapHeaders(header);
  const body = rows.slice(1).filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim() !== ""));
  const seen = new Set<string>();
  const results = body.slice(0, MAX_IMPORT_ROWS).map((cells, i) => {
    const r = normalizeRow(cells, map, i + 2, fileName);
    let duplicate = false;
    if (r.row) {
      const k = dupKey(r.row.investor);
      duplicate = seen.has(k);
      seen.add(k);
    }
    return { ...r, duplicate };
  });
  return { map, unknown, results, truncated: body.length > MAX_IMPORT_ROWS, total: body.length };
}
