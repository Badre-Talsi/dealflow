"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerDocument } from "@/app/[lang]/app/(workspace)/documents/actions";
import type { ModuleDictionary } from "@/i18n/modules";
import { fileSize as fmtSize } from "@/lib/format";

const MAX = 50 * 1024 * 1024;
type Item = { key: string; name: string; size: number; state: "uploading" | "done" | "error"; msg?: string };

/** Storage-safe file name; the original name is kept in the database. */
function safeName(name: string) {
  const base = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\.pdf$/i, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "documento";
  return `${base}.pdf`;
}

async function isPdf(file: File) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...head) === "%PDF-";
}

async function sha256(file: File) {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}


export function DocumentUploader({ lang, orgId, assets, t }: {
  lang: string; orgId: string; assets: { id: string; label: string }[]; t: ModuleDictionary["documents"];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [asset, setAsset] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [, startTransition] = useTransition();
  const busy = items.some((i) => i.state === "uploading");

  const patch = (key: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  async function uploadOne(file: File) {
    const key = crypto.randomUUID();
    setItems((xs) => [{ key, name: file.name, size: file.size, state: "uploading" as const }, ...xs].slice(0, 8));
    try {
      if (!/\.pdf$/i.test(file.name) || !(await isPdf(file))) return patch(key, { state: "error", msg: t.notPdf });
      if (file.size > MAX) return patch(key, { state: "error", msg: t.tooBig });
      const path = `${orgId}/${key}/${safeName(file.name)}`;
      const [hash, up] = await Promise.all([
        sha256(file),
        createClient().storage.from("documents").upload(path, file, { contentType: "application/pdf", upsert: false }),
      ]);
      if (up.error) return patch(key, { state: "error", msg: t.failed });
      const res = await registerDocument({ lang, path, name: file.name, size: file.size, sha256: hash, assetId: asset || null });
      if (!res.ok) return patch(key, { state: "error", msg: res.error === "forbidden" ? t.readOnly : t.failed });
      patch(key, { state: "done" });
    } catch {
      patch(key, { state: "error", msg: t.failed });
    }
  }

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    await Promise.all(Array.from(files).slice(0, 10).map(uploadOne));
    startTransition(() => router.refresh());
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void handle(e.dataTransfer.files); }}
        className={`drop3d relative flex items-center overflow-hidden rounded-2xl border bg-ink-950 px-8 py-9 text-paper transition ${over ? "is-over border-brass" : "border-line-dark"}`}
        data-testid="dropzone"
      >
        <div className="ledger-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <div className="doc-stack" aria-hidden="true">
            <span /><span /><span><b>PDF</b><i /><i /><i /></span>
          </div>
          <div>
            <p className="font-display text-[26px] leading-tight">{t.drop}</p>
            <p className="mt-1 text-[13.5px] text-muted-dark">
              {t.or}{" "}
              <button type="button" onClick={() => input.current?.click()} className="font-medium text-brass underline-offset-4 hover:underline">{t.browse}</button>
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] text-muted-dark">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brass" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg>
              {t.hint}
            </p>
          </div>
        </div>
        <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" aria-label={t.uploadCta}
          onChange={(e) => { void handle(e.currentTarget.files); e.currentTarget.value = ""; }} />
      </div>

      <div className="rounded-2xl border border-line bg-white p-5">
        <label className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted" htmlFor="doc-asset">{t.asset}</label>
        <select id="doc-asset" value={asset} onChange={(e) => setAsset(e.target.value)} disabled={busy}
          className="mt-2 w-full rounded-md border border-line bg-white px-3 py-2 text-[13.5px] outline-none focus:border-ink-600">
          <option value="">{t.noAsset}</option>
          {assets.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
        <ul className="mt-4 grid gap-2" aria-live="polite">
          {items.map((i) => (
            <li key={i.key} className="rounded-md border border-line px-3 py-2 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{i.name}</span>
                <span className={i.state === "done" ? "text-verified" : i.state === "error" ? "text-danger" : "text-muted"}>
                  {i.state === "done" ? `✓ ${t.uploaded}` : i.state === "error" ? "✕" : fmtSize(i.size)}
                </span>
              </div>
              {i.state === "uploading" && <div className="upload-bar mt-1.5" aria-label={t.uploading} />}
              {i.msg && <p className="mt-1 text-danger">{i.msg}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
