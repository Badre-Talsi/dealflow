import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Reading and hashing 50 MB from storage takes seconds; leave room for a slow connection. */
export const maxDuration = 60;

export type VerifyLine =
  | { read: number; total: number }
  | { result: "match" | "mismatch" | "missing" | "error"; at: string };

/**
 * Reads the file that is stored right now, computes its SHA-256 on the server and compares it
 * with the fingerprint registered at upload. Access is the same as opening the document: the row
 * is only visible to its organisation (RLS) and storage checks membership again.
 * Answers one JSON object per line, so the page can show progress on large files. A verdict is
 * only given after the whole file has been read; anything else is reported as "error".
 */
export async function POST(_req: NextRequest, ctx: RouteContext<"/[lang]/app/documents/[id]/verify">) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return new NextResponse("Unauthorized", { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  const { data: doc } = await supabase.from("documents").select("storage_path, sha256").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Not found", { status: 404 });
  if (!doc.sha256) return new NextResponse("No fingerprint", { status: 409 });

  const abort = new AbortController();
  const line = (x: VerifyLine) => new TextEncoder().encode(`${JSON.stringify(x)}\n`);
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      const end = (result: "match" | "mismatch" | "missing" | "error") => out.enqueue(line({ result, at: new Date().toISOString() }));
      try {
        const { data: signed, error } = await supabase.storage.from("documents").createSignedUrl(doc.storage_path, 60);
        if (error || !signed?.signedUrl) end(error && "status" in error && error.status && Number(error.status) >= 500 ? "error" : "missing");
        else {
          const file = await fetch(signed.signedUrl, { cache: "no-store", signal: abort.signal });
          const total = Number(file.headers.get("content-length") ?? 0);
          if (!file.ok || !file.body) end(file.status === 404 || file.status === 400 ? "missing" : "error");
          else {
            const hash = createHash("sha256");
            let read = 0, told = 0;
            const reader = file.body.getReader();
            for (let c = await reader.read(); !c.done; c = await reader.read()) {
              hash.update(c.value);
              read += c.value.byteLength;
              if (read - told >= 2_000_000) { told = read; out.enqueue(line({ read, total })); }
            }
            end(total && read !== total ? "error" : hash.digest("hex") === doc.sha256 ? "match" : "mismatch");
          }
        }
      } catch {
        try { end("error"); } catch { /* the browser has gone */ }
      }
      try { out.close(); } catch { /* already closed */ }
    },
    cancel() { abort.abort(); },
  });
  return new NextResponse(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
