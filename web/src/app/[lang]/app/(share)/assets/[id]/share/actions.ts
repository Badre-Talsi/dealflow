"use server";
import { refresh } from "next/cache";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireOrg } from "@/lib/session";
import { oneOf, text } from "@/lib/forms";
import { checkBlindText, loadBlindSheet, sheetText } from "@/lib/blind-sheet";
import { loadShareSheet } from "@/lib/share-sheet";
import type { Finding } from "@/lib/blind-check";

export type SheetState = { ok?: "saved" | "approved"; error?: "leak" | "forbidden" | "confirm" | "changed" | "empty" | "generic"; findings?: Finding[] } | null;

/** The PDF font covers Latin letters; anything else (emoji, symbols) is left out here so that screen and PDF match. */
const printable = (s: string) => s.normalize("NFC").replace(/\r/g, "").replace(/[^\n\u0020-\u007e\u00a0-\u00ff\u0152\u0153\u2010-\u2015\u2018-\u201e\u2022\u2026\u20ac\u2122]/g, "").trim();
const locale = (l: string): Locale => (hasLocale(l) ? l : "es");

export async function saveSheet(l: string, assetId: string, _p: SheetState, fd: FormData): Promise<SheetState> {
  const lang = locale(l), { supabase, org } = await requireOrg(lang);
  if (org.role === "viewer") return { error: "forbidden" };
  const row = {
    lang: oneOf(fd, "lang", ["es", "en"] as const, lang),
    summary: printable(text(fd, "summary", 900) ?? ""),
    highlights: printable(text(fd, "highlights", 900) ?? "").split("\n").map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean).slice(0, 6),
    contact: printable(text(fd, "contact", 160) ?? "").replace(/\n/g, " "),
  };
  if (!row.summary) return { error: "empty" };
  try {
    const { findings } = await checkBlindText(lang, assetId, sheetText(row), row.contact);
    // Not even the draft keeps them: the whole team can read it.
    if (findings.some((f) => f.level === "block")) return { error: "leak", findings };
  } catch { return { error: "generic" }; }

  const { sheet } = await loadBlindSheet(lang, assetId);
  const r = sheet
    ? await supabase.from("blind_sheets").update({ ...row, status: "draft" }).eq("id", sheet.id).select("id")
    : await supabase.from("blind_sheets").insert({ ...row, org_id: org.id, asset_id: assetId }).select("id");
  if (r.error || !r.data?.length) return { error: r.error?.code === "42501" ? "forbidden" : "generic" };
  refresh();
  return { ok: "saved" };
}

/** Approves exactly the version the administrator had on screen. The database checks the role again. */
export async function approveSheet(l: string, assetId: string, seen: string, _p: SheetState, fd: FormData): Promise<SheetState> {
  const lang = locale(l), { supabase, isAdmin } = await requireOrg(lang);
  if (!isAdmin) return { error: "forbidden" };
  if (fd.get("confirm") !== "on") return { error: "confirm" };
  const { sheet } = await loadBlindSheet(lang, assetId);
  if (!sheet || sheet.updated_at !== seen) return { error: "changed" };
  const facts = await loadShareSheet(sheet.lang, assetId);
  if (!facts) return { error: "generic" };
  try {
    const { findings } = await checkBlindText(lang, assetId, sheetText(sheet), sheet.contact);
    if (findings.some((f) => f.level === "block")) return { error: "leak", findings };
  } catch { return { error: "generic" }; }
  const r = await supabase.from("blind_sheets").update({ status: "approved", facts }).eq("id", sheet.id).eq("updated_at", seen).select("id");
  if (r.error) return { error: r.error.code === "42501" ? "forbidden" : "generic" };
  if (!r.data.length) return { error: "changed" };
  refresh();
  return { ok: "approved" };
}
