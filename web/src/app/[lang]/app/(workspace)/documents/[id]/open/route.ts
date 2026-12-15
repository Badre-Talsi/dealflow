import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Opens a document through a short-lived signed link (60 s). Access is decided by the
 * database: the row is only visible to members of its organisation (RLS), and the
 * storage read policy checks membership again before signing.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/[lang]/app/documents/[id]/open">) {
  const { lang, id } = await ctx.params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return NextResponse.redirect(new URL(`/${lang === "en" ? "en" : "es"}/login`, req.url));
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });

  const { data: doc } = await supabase.from("documents").select("storage_path, name").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Not found", { status: 404 });
  const download = req.nextUrl.searchParams.get("download") === "1";
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(doc.storage_path, 60, download ? { download: doc.name } : undefined);
  if (error || !data?.signedUrl) return new NextResponse("Not found", { status: 404 });
  const res = NextResponse.redirect(data.signedUrl);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
