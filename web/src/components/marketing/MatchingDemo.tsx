"use client";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { MATCH_EVENT } from "./MatchingConstellation";

const focus = (i: number | null) => window.dispatchEvent(new CustomEvent(MATCH_EVENT, { detail: i }));

export function MatchingDemo({ t }: { t: Dictionary["matching"] }) {
  const [approved, setApproved] = useState<Record<number, boolean>>({});
  return (
    <div className="rounded-xl border border-line-dark bg-ink-900 p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3 rounded-lg border border-line-dark bg-ink-950/40 px-4 py-3">
        <span className="h-2 w-2 rounded-full bg-brass" />
        <span className="text-[15px] text-paper">{t.asset}</span>
      </div>
      <ul className="space-y-2.5">
        {t.rows.map((r, i) => {
          const tone = r.score >= 85 ? "text-verified" : r.score >= 70 ? "text-brass" : "text-muted-dark";
          return (
            <li key={r.name} onPointerEnter={() => focus(i)} onPointerLeave={() => focus(null)} className="rounded-lg border border-line-dark bg-ink-800 p-4 transition-colors hover:border-brass/50">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`font-display text-[34px] leading-none tabular-nums ${tone}`}>{r.score}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[16.5px] text-paper">{r.name}</div>
                  <div className="text-[13.5px] text-muted-dark">{r.src}</div>
                </div>
                <button
                  onClick={() => setApproved((a) => ({ ...a, [i]: !a[i] }))}
                  aria-pressed={!!approved[i]}
                  className={`rounded-md border px-3 py-2 max-sm:basis-full sm:py-1.5 text-[14px] transition ${approved[i] ? "border-verified bg-verified/15 text-paper" : "border-line-dark text-muted-dark hover:text-paper"}`}
                >
                  {approved[i] ? "✓ " : ""}{t.approve}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[13px] text-muted-dark">{t.reasonsLabel}</span>
                {r.reasons.map((x) => (
                  <span key={x} className="rounded bg-ink-700 px-2 py-0.5 text-[13px] text-paper/85">{x}</span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
