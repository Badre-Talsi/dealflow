import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

/**
 * Whether this site's own database already has the blind sheets (migration 0008), so the public
 * pages never announce as working something that is not. The table is closed to visitors: the
 * answer "permission denied" is what proves that it exists. Nothing is read from it.
 */
export async function blindSheetsReady(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  if (!isSupabaseConfigured()) return false;
  const { url, key } = supabaseEnv();
  try {
    const { error } = await createClient(url, key, { auth: { persistSession: false } }).from("blind_sheets").select("id").limit(1);
    return !error || error.code === "42501";
  } catch { return false; }
}
