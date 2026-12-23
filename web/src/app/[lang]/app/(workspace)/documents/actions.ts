"use server";
import { refresh } from "next/cache";
import { requireOrg } from "@/lib/session";
import { hasLocale } from "@/i18n/config";

/**
 * Documents are uploaded by the browser straight to the private `documents` bucket
 * (server actions cannot carry 50 MB bodies). The storage policies only accept paths
 * under an organisation where the user can write. This action then re-checks
 * everything on the server before the file is registered:
 * path shape and organisation, that the object really exists, its size and type,
 * and it stamps the uploader from the verified session, never from the browser.
 * Since migration 0007 the database stamps author and date itself and does not let
 * anyone change them, the fingerprint or the file afterwards.
 */
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export type RegisterInput = { lang: string; path: string; name: string; size: number; sha256: string; assetId: string | null };
export type RegisterResult = { ok: true } | { ok: false; error: "forbidden" | "invalid" | "missing" | "generic" };

export async function registerDocument(input: RegisterInput): Promise<RegisterResult> {
  const lang = hasLocale(input.lang) ? input.lang : "es";
  const { supabase, org, userId } = await requireOrg(lang);
  if (org.role === "viewer") return { ok: false, error: "forbidden" };

  const m = new RegExp(`^${org.id}/(${UUID})/([A-Za-z0-9._-]{1,120}\\.pdf)$`).exec(input.path);
  const name = String(input.name ?? "").trim().slice(0, 200);
  // Without a fingerprint the document could never be checked later, so it is not registered.
  if (!m || !/^[0-9a-f]{64}$/.test(input.sha256) || !name || !Number.isInteger(input.size) || input.size <= 0 || input.size > MAX_PDF_BYTES) return { ok: false, error: "invalid" };

  // The object must exist in this organisation's folder, with the declared size and type.
  const { data: listed, error: listErr } = await supabase.storage.from("documents").list(`${org.id}/${m[1]}`, { limit: 5 });
  if (listErr) return { ok: false, error: "generic" };
  const obj = listed?.find((o) => o.name === m[2]);
  const meta = (obj?.metadata ?? {}) as { size?: number; mimetype?: string };
  if (!obj || meta.size !== input.size || meta.mimetype !== "application/pdf") return { ok: false, error: "missing" };

  let assetId: string | null = null;
  if (input.assetId) {
    const { data: a } = await supabase.from("assets").select("id").eq("org_id", org.id).eq("id", input.assetId).maybeSingle();
    if (!a) return { ok: false, error: "invalid" };
    assetId = a.id;
  }

  const { error } = await supabase.from("documents").insert({
    org_id: org.id, asset_id: assetId, name, storage_path: input.path,
    mime_type: "application/pdf", size_bytes: input.size, sha256: input.sha256, uploaded_by: userId,
  });
  if (error) return { ok: false, error: error.code === "42501" ? "forbidden" : "generic" };
  refresh();
  return { ok: true };
}

export type DeleteState = { ok?: true; error?: "forbidden" | "generic" } | null;

export async function deleteDocument(lang: string, _prev: DeleteState, fd: FormData): Promise<DeleteState> {
  const { supabase, org, isAdmin } = await requireOrg(hasLocale(lang) ? lang : "es");
  if (!isAdmin) return { error: "forbidden" };
  const id = String(fd.get("id") ?? "");
  const { data: doc } = await supabase.from("documents").select("id, storage_path").eq("org_id", org.id).eq("id", id).maybeSingle();
  if (!doc) return { error: "generic" };
  const { error: delErr } = await supabase.from("documents").delete().eq("id", doc.id).eq("org_id", org.id);
  if (delErr) return { error: delErr.code === "42501" ? "forbidden" : "generic" };
  await supabase.storage.from("documents").remove([doc.storage_path]);
  refresh();
  return { ok: true };
}
