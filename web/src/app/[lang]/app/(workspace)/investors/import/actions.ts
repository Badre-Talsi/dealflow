"use server";
import { refresh } from "next/cache";
import { randomUUID } from "node:crypto";
import { requireOrg } from "@/lib/session";
import { hasLocale } from "@/i18n/config";
import { dupKey, normalizeSheet, MAX_IMPORT_ROWS } from "@/lib/investor-import";

export type ImportResult =
  | { ok: true; created: number; withCriteria: number; duplicates: number; invalid: number }
  | { ok: false; error: "forbidden" | "consent" | "empty" | "too_many" | "limit" | "generic"; room?: number };

/**
 * Imports investors (and their criteria) from a spreadsheet already read in the browser.
 * Nothing from the browser is trusted: every row is normalised and validated again here,
 * duplicates against the CRM are skipped, and the plan limit is checked before inserting.
 * RLS still decides on every insert.
 */
export async function importInvestors(lang: string, input: { rows: unknown[][]; fileName: string; lawfulBasis: boolean }): Promise<ImportResult> {
  const { supabase, org } = await requireOrg(hasLocale(lang) ? lang : "es");
  if (org.role === "viewer") return { ok: false, error: "forbidden" };
  if (!input.lawfulBasis) return { ok: false, error: "consent" };
  if (!Array.isArray(input.rows) || input.rows.length < 2) return { ok: false, error: "empty" };
  if (input.rows.length > MAX_IMPORT_ROWS + 1) return { ok: false, error: "too_many" };

  // Only plain cell values are accepted.
  const rows = input.rows.map((r) => (Array.isArray(r) ? r.slice(0, 60).map((c) => (typeof c === "string" || typeof c === "number" || typeof c === "boolean" || c === null ? c : String(c ?? ""))) : []));
  const fileName = String(input.fileName ?? "").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 80);
  const sheet = normalizeSheet(rows, fileName);

  const { data: existing } = await supabase.from("investors").select("name, company, email").eq("org_id", org.id).limit(20000);
  const known = new Set((existing ?? []).map((e) => dupKey({ name: e.name, company: e.company, email: e.email })));

  const valid = sheet.results.filter((r) => r.row && !r.duplicate);
  const fresh = valid.filter((r) => !known.has(dupKey(r.row!.investor)));
  const duplicates = sheet.results.filter((r) => r.duplicate).length + (valid.length - fresh.length);
  const invalid = sheet.results.filter((r) => !r.row).length;
  if (fresh.length === 0) return { ok: true, created: 0, withCriteria: 0, duplicates, invalid };

  // Plan limit (the database enforces it too; checking first avoids a half-explained failure).
  if (org.plan) {
    const { data: plan } = await supabase.from("plans").select("max_investors").eq("code", org.plan).maybeSingle();
    if (plan?.max_investors != null) {
      const room = plan.max_investors - (existing ?? []).length;
      if (fresh.length > room) return { ok: false, error: "limit", room: Math.max(0, room) };
    }
  }

  const investors = fresh.map((r) => ({ id: randomUUID(), org_id: org.id, lawful_basis: "legitimate_interest", ...r.row!.investor }));
  for (let i = 0; i < investors.length; i += 500) {
    const { error } = await supabase.from("investors").insert(investors.slice(i, i + 500));
    if (error) return { ok: false, error: error.code === "DF003" ? "limit" : error.code === "42501" ? "forbidden" : "generic" };
  }
  const criteria = fresh.flatMap((r, i) => (r.row!.criteria ? [{ org_id: org.id, investor_id: investors[i].id, currency: "EUR", ...r.row!.criteria }] : []));
  for (let i = 0; i < criteria.length; i += 500) {
    const { error } = await supabase.from("investor_criteria").insert(criteria.slice(i, i + 500));
    if (error) return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true, created: investors.length, withCriteria: criteria.length, duplicates, invalid };
}
