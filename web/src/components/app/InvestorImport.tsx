"use client";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { normalizeSheet } from "@/lib/investor-import";
import type { ImportResult } from "@/app/[lang]/app/(workspace)/investors/import/actions";
import { getModuleDictionary, type ModuleDictionary } from "@/i18n/modules";
import type { Locale } from "@/i18n/config";

type T = ModuleDictionary["importer"];
type Cats = Record<string, string>;
const PREVIEW = 200;

/** Minimal RFC 4180 CSV reader with delimiter detection (; , or tab). */
function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = [";", ",", "\t"].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** UTF-8 first; spreadsheets saved by Excel in Spain are often Windows-1252. */
function decode(buf: ArrayBuffer) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, ""); }
  catch { return new TextDecoder("windows-1252").decode(buf); }
}

async function readFile(file: File): Promise<unknown[][]> {
  if (/\.(csv|txt)$/i.test(file.name)) return parseCsv(decode(await file.arrayBuffer()));
  const { readSheet } = await import("read-excel-file/browser");
  return (await readSheet(file)) as unknown[][];
}

export function InvestorImport({ lang, importAction }: {
  lang: Locale;
  importAction: (lang: string, input: { rows: unknown[][]; fileName: string; lawfulBasis: boolean }) => Promise<ImportResult>;
}) {
  const dict = getModuleDictionary(lang);
  const t: T = dict.importer, cats: Cats = dict.categories, strat: Cats = dict.strategies;
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileErr, setFileErr] = useState(false);
  const [file, setFile] = useState<{ name: string; rows: unknown[][] } | null>(null);
  const [lawful, setLawful] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();

  const sheet = useMemo(() => (file ? normalizeSheet(file.rows, file.name) : null), [file]);
  const ready = sheet?.results.filter((r) => r.row && !r.duplicate) ?? [];
  const withCriteria = ready.filter((r) => r.row!.criteria).length;
  const errors = sheet?.results.filter((r) => !r.row).length ?? 0;
  const dups = sheet?.results.filter((r) => r.duplicate).length ?? 0;
  const label = (f: string) => t.field[f] ?? f;

  async function load(f: File | undefined) {
    if (!f) return;
    setBusy(true); setFileErr(false); setResult(null); setLawful(false);
    try {
      const rows = await readFile(f);
      if (!rows.length) throw new Error("empty");
      setFile({ name: f.name, rows });
    } catch { setFile(null); setFileErr(true); }
    finally { setBusy(false); }
  }

  function submit() {
    if (!file) return;
    start(async () => { setResult(await importAction(lang, { rows: file.rows, fileName: file.name, lawfulBasis: lawful })); });
  }

  if (result?.ok) {
    return (
      <div className="rounded-2xl border border-verified/40 bg-white p-8 text-center" role="status">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-verified text-[22px] text-white">✓</div>
        <p className="text-[17px] font-medium">{result.created ? t.done(result.created, result.withCriteria) : t.nothingNew}</p>
        {(result.duplicates > 0 || result.invalid > 0) && <p className="mt-1 text-[13.5px] text-muted">{t.skipped(result.duplicates, result.invalid)}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href={`/${lang}/app/matching`} className="rounded-md bg-ink-900 px-4 py-2 text-[13.5px] font-medium text-paper hover:bg-ink-700">{t.viewMatching}</Link>
          <Link href={`/${lang}/app/investors`} className="rounded-md border border-line bg-white px-4 py-2 text-[13.5px] hover:border-ink-600">{t.viewInvestors}</Link>
          <button type="button" onClick={() => { setFile(null); setResult(null); }} className="px-3 py-2 text-[13px] text-muted underline">{t.restart}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void load(e.dataTransfer.files[0]); }}
          className={`drop3d relative flex items-center overflow-hidden rounded-2xl border bg-ink-950 px-8 py-8 text-paper transition ${over ? "is-over border-brass" : "border-line-dark"}`}
        >
          <div className="ledger-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <div className="doc-stack" aria-hidden="true"><span /><span /><span><b style={{ background: "#2f8f6b" }}>XLSX</b><i /><i /><i /></span></div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-brass">{t.step2}</p>
              <p className="mt-1 font-display text-[26px] leading-tight">{t.drop}</p>
              <button type="button" onClick={() => input.current?.click()} className="mt-1 text-[13.5px] font-medium text-brass underline-offset-4 hover:underline">{t.browse}</button>
              <p className="mt-3 text-[11.5px] text-muted-dark">{busy ? t.reading : t.hint}</p>
            </div>
          </div>
          <input ref={input} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-label={t.drop}
            onChange={(e) => { void load(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted">{t.step1}</p>
          <p className="mt-2 text-[13px] leading-6 text-muted">{t.step1Body}</p>
          <a href={`/plantillas/${lang === "es" ? "inversores-dealflow.xlsx" : "investors-dealflow.xlsx"}`} download className="mt-4 inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-[13px] font-medium hover:border-ink-600">↓ {t.template}</a>
        </div>
      </div>

      {fileErr && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/5 px-4 py-3 text-[13.5px] text-danger">{t.badFile}</p>}

      {sheet && file && (
        <section className="rounded-2xl border border-line bg-white p-6" data-testid="import-preview">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-medium">{t.step3}</h2>
            <span className="text-[12.5px] text-muted">{t.file}: <b className="font-medium text-ink-900">{file.name}</b> · {sheet.total} {t.rows}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {([[t.counts.ready, ready.length, "text-verified"], [t.counts.criteria, withCriteria, "text-ink-900"], [t.counts.errors, errors, errors ? "text-danger" : "text-ink-900"], [t.counts.duplicates, dups, "text-ink-900"]] as const).map(([k, v, c]) => (
              <div key={k} className="rounded-xl border border-line p-3">
                <div className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</div>
                <div className={`mt-1 text-[24px] font-medium tabular-nums ${c}`}>{v}</div>
              </div>
            ))}
          </div>
          {sheet.map.name === undefined && <p role="alert" className="mt-4 text-[13.5px] text-danger">{t.noName}</p>}
          {sheet.unknown.length > 0 && <p className="mt-4 text-[12.5px] text-muted">{t.unknownCols} {sheet.unknown.join(", ")}</p>}
          {sheet.truncated && <p className="mt-2 text-[12.5px] text-warning">{t.truncated}</p>}

          <div className="mt-4 max-h-[440px] overflow-auto rounded-lg border border-line">
            <table className="w-full min-w-[720px] text-[12.5px]">
              <thead className="sticky top-0 bg-mist"><tr>
                {[t.cols.line, t.cols.investor, t.cols.criteria, t.cols.status].map((h) => <th key={h} className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{h}</th>)}
              </tr></thead>
              <tbody>
                {sheet.results.slice(0, PREVIEW).map((r) => {
                  const c = r.row?.criteria;
                  return (
                    <tr key={r.line} className={`border-t border-line align-top ${!r.row ? "bg-danger/5" : r.duplicate ? "bg-mist/60" : ""}`} data-testid="import-row">
                      <td className="px-3 py-2 font-mono text-muted">{r.line}</td>
                      <td className="px-3 py-2">
                        <div className="font-medium">{r.row?.investor.name ?? r.label ?? "—"}</div>
                        {r.row && <div className="text-muted">{[r.row.investor.company, r.row.investor.email].filter(Boolean).join(" · ")}</div>}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {!c ? t.noCriteria : [
                          c.categories.map((x) => cats[x] ?? x).join(", "),
                          c.countries.join(", "),
                          c.min_ticket !== null || c.max_ticket !== null ? `${c.min_ticket ? (c.min_ticket / 1e6).toLocaleString(lang) + " M€" : "…"} – ${c.max_ticket ? (c.max_ticket / 1e6).toLocaleString(lang) + " M€" : "…"}` : "",
                          c.strategies.map((x) => strat[x] ?? x).join(", "),
                          c.min_yield_pct !== null ? `≥ ${c.min_yield_pct.toLocaleString(lang)} %` : "",
                        ].filter(Boolean).join(" · ")}
                      </td>
                      <td className="px-3 py-2">
                        {r.errors.map((e, i) => <div key={i} className="text-danger">✕ {label(e.field)}: {t.issue[e.code]}{e.value ? ` («${e.value}»)` : ""}</div>)}
                        {r.row && (r.duplicate ? <span className="text-muted">{t.dup}</span> : <span className="text-verified">✓ {t.ok}</span>)}
                        {r.warnings.map((w, i) => <div key={i} className="text-warning">! {label(w.field)}: {t.issue[w.code]} («{w.value}»)</div>)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {sheet.results.length > PREVIEW && <p className="mt-2 text-[12px] text-muted">{t.showing(PREVIEW, sheet.results.length)}</p>}

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg bg-mist/60 p-4 text-[13px] leading-5">
            <input type="checkbox" checked={lawful} onChange={(e) => setLawful(e.target.checked)} className="mt-0.5 h-4 w-4 accent-ink-900" />
            <span>{t.lawful}<span className="mt-1 block text-[12px] text-muted">{t.legalNote}</span></span>
          </label>
          {result && !result.ok && <p role="alert" className="mt-3 text-[13.5px] text-danger">{t.err[result.error]}{result.error === "limit" && result.room !== undefined ? ` ${t.room(result.room)}` : ""}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={submit} disabled={!lawful || pending || ready.length === 0}
              className="rounded-md bg-ink-900 px-4 py-2.5 text-[13.5px] font-medium text-paper transition hover:bg-ink-700 disabled:cursor-not-allowed disabled:opacity-50">
              {pending ? t.importing : t.submit(ready.length)}
            </button>
            <button type="button" onClick={() => setFile(null)} className="text-[13px] text-muted underline">{t.restart}</button>
          </div>
        </section>
      )}
    </div>
  );
}
