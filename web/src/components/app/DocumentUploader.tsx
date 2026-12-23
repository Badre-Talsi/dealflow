"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerDocument } from "@/app/[lang]/app/(workspace)/documents/actions";
import type { ModuleDictionary } from "@/i18n/modules";
import { fileSize as fmtSize } from "@/lib/format";
import { Button, Card, Select } from "@/components/ui/primitives";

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
    <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_300px]">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void handle(e.dataTransfer.files); }}
        className={`rounded-md border border-dashed bg-white p-5 transition ${over ? "border-ink-800 bg-mist" : "border-field"}`}
        data-testid="dropzone"
      >
        <p className="font-semibold">{t.drop}</p>
        <p className="mb-2 text-[12px] text-muted">{t.hint}</p>
        <Button type="button" variant="secondary" onClick={() => input.current?.click()}>{t.browse}</Button>
        <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" aria-label={t.uploadCta}
          onChange={(e) => { void handle(e.currentTarget.files); e.currentTarget.value = ""; }} />
      </div>

      <Card className="p-3">
        <label className="mb-1 block text-[12px] font-medium" htmlFor="doc-asset">{t.asset}</label>
        <Select id="doc-asset" value={asset} onChange={(e) => setAsset(e.target.value)} disabled={busy}>
          <option value="">{t.noAsset}</option>
          {assets.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </Select>
        <ul className="mt-2 divide-y divide-line text-[12px]" aria-live="polite">
          {items.map((i) => (
            <li key={i.key} className="py-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{i.name}</span>
                <span className={`shrink-0 ${i.state === "done" ? "text-verified" : i.state === "error" ? "text-danger" : "text-muted"}`}>
                  {i.state === "done" ? `✓ ${t.uploaded}` : i.state === "error" ? "✕" : `${t.uploading} ${fmtSize(i.size)}`}
                </span>
              </div>
              {i.msg && <p className="text-danger">{i.msg}</p>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
