"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasLocale } from "@/i18n/config";
import {
  type ActionState, ASSET_STATUS, CATEGORIES, COUNTRIES, CRITERIA_SOURCE, CURRENCIES, EXCLUSIVITY, INVESTOR_TYPES,
  MANDATE_TYPES, RELATIONSHIP, SIGNATURE, STRATEGIES, date, dbError, int, many, num, oneOf, phone, text,
} from "@/lib/forms";

const L = (l: string) => (hasLocale(l) ? l : "en");
const pctOk = (v: number | null) => v === null || (v >= 0 && v <= 100);

// ----------------------------------------------------------------- Assets
export async function saveAsset(l: string, orgId: string, assetId: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const row = {
    org_id: orgId,
    reference: text(fd, "reference", 40),
    name: text(fd, "name", 160),
    category: oneOf(fd, "category", CATEGORIES, "other"),
    property_type: text(fd, "property_type", 80),
    status: oneOf(fd, "status", ASSET_STATUS, "draft"),
    country_code: oneOf(fd, "country_code", COUNTRIES, "ES"),
    region: text(fd, "region", 80),
    city: text(fd, "city", 80),
    units: int(fd, "units"),
    surface_sqm: num(fd, "surface_sqm"),
    currency: oneOf(fd, "currency", CURRENCIES, "EUR"),
    asking_price: num(fd, "asking_price"),
    yield_pct: num(fd, "yield_pct"),
    occupancy_pct: num(fd, "occupancy_pct"),
    internal_notes: text(fd, "internal_notes", 4000),
    strategies: many(fd, "strategies", STRATEGIES) as string[] | undefined,
  };
  if (!row.reference || !row.name || !pctOk(row.occupancy_pct) || (row.asking_price !== null && row.asking_price < 0)) return { error: "generic" };

  const supabase = await createClient();
  let id = assetId;
  // If migration 0006 (assets.strategies) is not applied yet, save everything else.
  const missingColumn = (code?: string) => code === "PGRST204" || code === "42703";
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { strategies: _s, ...rowWithout } = row;
  if (id) {
    let { error } = await supabase.from("assets").update(row).eq("id", id).eq("org_id", orgId);
    if (error && missingColumn(error.code)) ({ error } = await supabase.from("assets").update(rowWithout).eq("id", id).eq("org_id", orgId));
    if (error) return { error: dbError(error.code) };
  } else {
    let { data, error } = await supabase.from("assets").insert(row).select("id").single();
    if (error && missingColumn(error.code)) ({ data, error } = await supabase.from("assets").insert(rowWithout).select("id").single());
    if (error || !data) return { error: dbError(error?.code) };
    id = data.id as string;
  }

  // Confidential layer: only sent when the form showed it (the user is allowed to see it).
  if (fd.get("has_confidential") === "1") {
    const conf = {
      asset_id: id, org_id: orgId,
      exact_address: text(fd, "exact_address", 300),
      owner_name: text(fd, "owner_name", 160),
      seller_name: text(fd, "seller_name", 160),
    };
    const { error } = await supabase.from("asset_confidential").upsert(conf, { onConflict: "asset_id" });
    if (error) return { error: dbError(error.code) };
  }
  redirect(`/${L(l)}/app/assets/${id}`);
}

export async function deleteAsset(l: string, fd: FormData) {
  const supabase = await createClient();
  await supabase.from("assets").delete().eq("id", String(fd.get("id") ?? "")); // RLS: admins only
  redirect(`/${L(l)}/app/assets`);
}

// ----------------------------------------------------------------- Mandates
export async function saveMandate(l: string, orgId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const start = date(fd, "start_date"), end = date(fd, "end_date");
  if (start && end && end < start) return { error: "dates" };
  const fee = num(fd, "commission_pct");
  if (!pctOk(fee)) return { error: "generic" };
  const row = {
    org_id: orgId,
    asset_id: text(fd, "asset_id", 40),
    reference: text(fd, "reference", 40),
    client_name: text(fd, "client_name", 160),
    intermediary_name: text(fd, "intermediary_name", 160),
    mandate_type: oneOf(fd, "mandate_type", MANDATE_TYPES, "sell_side"),
    exclusivity: oneOf(fd, "exclusivity", EXCLUSIVITY, "unknown"),
    start_date: start, end_date: end,
    commission: fee === null ? {} : { type: "pct", value: fee },
    signature_status: oneOf(fd, "signature_status", SIGNATURE, "not_signed"),
    scope_description: text(fd, "scope_description", 2000),
  };
  if (!row.asset_id || !row.reference || !row.client_name || !row.intermediary_name) return { error: "generic" };
  const supabase = await createClient();
  const { error } = await supabase.from("mandates").insert(row);
  if (error) return { error: dbError(error.code) };
  redirect(`/${L(l)}/app/assets/${row.asset_id}`);
}

export async function markMandateReviewed(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("mandates").update({ verification: "reviewed_internally" }).eq("id", String(fd.get("id") ?? "")); // DB trigger: admins only
  refresh();
}

// ----------------------------------------------------------------- Investors
export async function saveInvestor(l: string, orgId: string, investorId: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const tel = phone(fd, "phone_e164");
  if (tel === "invalid") return { error: "phone" };
  const follow = date(fd, "next_follow_up_at");
  const row = {
    org_id: orgId,
    name: text(fd, "name", 160),
    company: text(fd, "company", 160),
    investor_type: oneOf(fd, "investor_type", INVESTOR_TYPES, "other"),
    country_code: oneOf(fd, "country_code", COUNTRIES, "ES"),
    website: text(fd, "website", 200),
    contact_person: text(fd, "contact_person", 160),
    email: text(fd, "email", 320)?.toLowerCase() ?? null,
    phone_e164: tel,
    relationship_status: oneOf(fd, "relationship_status", RELATIONSHIP, "prospect"),
    source: text(fd, "source", 160),
    next_follow_up_at: follow ? `${follow}T09:00:00Z` : null,
    internal_notes: text(fd, "internal_notes", 4000),
  };
  if (!row.name) return { error: "generic" };
  const supabase = await createClient();
  let id = investorId;
  if (id) {
    const { error } = await supabase.from("investors").update(row).eq("id", id).eq("org_id", orgId);
    if (error) return { error: dbError(error.code) };
  } else {
    const { data, error } = await supabase.from("investors").insert(row).select("id").single();
    if (error) return { error: dbError(error.code) };
    id = data.id as string;
  }
  redirect(`/${L(l)}/app/investors/${id}`);
}

export async function addCriteria(orgId: string, investorId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const min = num(fd, "min_ticket"), max = num(fd, "max_ticket");
  if (min !== null && max !== null && max < min) return { error: "tickets" };
  const row = {
    org_id: orgId, investor_id: investorId,
    categories: many(fd, "categories", CATEGORIES),
    countries: many(fd, "countries", COUNTRIES),
    strategies: many(fd, "strategies", STRATEGIES),
    min_ticket: min, max_ticket: max,
    min_yield_pct: num(fd, "min_yield_pct"),
    regions: (text(fd, "regions", 300) ?? "").split(",").map((r) => r.trim()).filter(Boolean).slice(0, 12),
    source: oneOf(fd, "source", CRITERIA_SOURCE, "inferred_by_user"),
    evidence: text(fd, "evidence", 300),
  };
  const supabase = await createClient();
  const { error } = await supabase.from("investor_criteria").insert(row);
  if (error) return { error: dbError(error.code) };
  refresh();
  return { ok: true };
}

export async function deleteCriteria(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("investor_criteria").delete().eq("id", String(fd.get("id") ?? ""));
  refresh();
}

export async function deleteInvestor(l: string, fd: FormData) {
  const supabase = await createClient();
  await supabase.from("investors").delete().eq("id", String(fd.get("id") ?? ""));
  redirect(`/${L(l)}/app/investors`);
}

// ----------------------------------------------------------------- Pipeline
export async function createDeal(l: string, orgId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { data: stage } = await supabase.from("deal_stages").select("id").eq("org_id", orgId).order("position").limit(1).single();
  const fee = num(fd, "commission_pct");
  if (!stage || !pctOk(fee)) return { error: "generic" };
  const row = {
    org_id: orgId,
    asset_id: text(fd, "asset_id", 40),
    stage_id: stage.id,
    title: text(fd, "title", 160),
    deal_value: num(fd, "deal_value"),
    commission_pct: fee,
    expected_close: date(fd, "expected_close"),
  };
  if (!row.asset_id || !row.title) return { error: "generic" };
  const { error } = await supabase.from("deals").insert(row);
  if (error) return { error: dbError(error.code) };
  redirect(`/${L(l)}/app/pipeline`);
}

export async function moveDeal(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("deals").update({ stage_id: String(fd.get("stage_id") ?? "") }).eq("id", String(fd.get("id") ?? ""));
  refresh();
}
