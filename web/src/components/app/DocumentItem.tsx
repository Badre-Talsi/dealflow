"use client";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import type { ModuleDictionary } from "@/i18n/modules";
import type { VerifyLine } from "@/app/[lang]/app/(workspace)/documents/[id]/verify/route";
import { fileSize } from "@/lib/format";
import { Button, buttonClass } from "@/components/ui/primitives";
import { LocalTime } from "@/components/app/LocalTime";

export type DocumentInfo = {
  id: string; name: string; size: number; createdAt: string; sha256: string | null;
  asset: { id: string; reference: string; name: string } | null;
  /** Name when the person is still on the team; "gone" when not; null when nobody was recorded. */
  author: { name: string } | "gone" | null;
};
type State = { busy: number | null } | { result: "match" | "mismatch" | "missing" | "error"; at: string } | null;

/** One document: who, when, fingerprint, and a check of the stored file against that fingerprint. */
export function DocumentItem({ doc, lang, t, remove }: { doc: DocumentInfo; lang: string; t: ModuleDictionary["documents"]; remove?: ReactNode }) {
  const [state, setState] = useState<State>(null);
  const [copied, setCopied] = useState<"no" | "yes" | "show">("no");
  const running = useRef(false);
  const busy = state !== null && "busy" in state;

  async function check() {
    if (running.current) return;
    running.current = true;
    setState({ busy: null });
    let end: State = { result: "error", at: new Date().toISOString() };
    try {
      const res = await fetch(`/${lang}/app/documents/${doc.id}/verify`, { method: "POST" });
      if (res.ok && res.body) {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (let c = await reader.read(); !c.done; c = await reader.read()) {
          const lines = (rest + c.value).split("\n");
          rest = lines.pop() ?? "";
          for (const l of lines) {
            const x = JSON.parse(l) as VerifyLine;
            if ("result" in x) end = x;
            else if (x.total) setState({ busy: Math.min(99, Math.round((x.read / x.total) * 100)) });
          }
        }
      }
    } catch { /* reported as "could not check" */ }
    running.current = false;
    setState(end);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(doc.sha256!); setCopied("yes"); }
    catch { setCopied("show"); } // no clipboard permission: show it whole so it can be selected
  }

  const cell = (k: string, v: ReactNode) => <div className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="break-words">{v}</dd></div>;
  const v = state && "result" in state ? state : null;

  return (
    <li className="rounded-md border border-line bg-white" data-testid="doc-row">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-3 pt-2.5">
        <div className="min-w-0 max-sm:w-full">
          <p className="break-words font-semibold">{doc.name}</p>
          <p className="text-[12px] text-muted">
            {doc.asset ? <><Link href={`/${lang}/app/assets/${doc.asset.id}`} className="hover:text-ink-900 hover:underline">{doc.asset.reference} · {doc.asset.name}</Link> · </> : null}{fileSize(doc.size)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {doc.sha256
            ? <Button type="button" variant="secondary" onClick={() => void check()} aria-disabled={busy} data-testid="verify">{busy ? `${t.checking}${state.busy === null ? "" : ` ${state.busy} %`}` : t.check}</Button>
            : <span className="text-[12px] text-muted">{t.noHashCheck}</span>}
          <a href={`/${lang}/app/documents/${doc.id}/open`} target="_blank" rel="noopener" className={buttonClass("secondary")}>{t.open}</a>
          {remove}
        </div>
      </div>
      <dl className="grid gap-x-4 gap-y-2 px-3 pb-2.5 pt-2 sm:grid-cols-3">
        {cell(t.by, doc.author === "gone" ? t.byGone : doc.author?.name ?? t.unknown)}
        {cell(t.registered, <LocalTime iso={doc.createdAt} lang={lang} />)}
        {cell(t.integrity, !doc.sha256 ? t.unknown : copied === "show" ? <span className="select-all break-all">{doc.sha256}</span> : (
          <span className="whitespace-nowrap tabular-nums"><span title={doc.sha256}>{doc.sha256.slice(0, 6)}…{doc.sha256.slice(-6)}</span>{" "}
            <button type="button" onClick={() => void copy()} className="ml-1 text-[12px] text-muted underline hover:text-ink-900">{copied === "yes" ? t.copied : t.copy}</button>
          </span>
        ))}
      </dl>
      <div role="status">
        {v && (
          <div className="border-t border-line px-3 py-2" data-testid="verdict" data-result={v.result}>
            <p className="flex items-center gap-1.5 font-medium">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${v.result === "match" ? "bg-verified" : v.result === "error" ? "bg-warning" : "bg-danger"}`} aria-hidden="true" />{t.verdict[v.result]}
            </p>
            <p className="text-[12px] text-muted">{t.verdictBody[v.result]} {t.checkedAt} <LocalTime iso={v.at} lang={lang} />.</p>
          </div>
        )}
      </div>
    </li>
  );
}
