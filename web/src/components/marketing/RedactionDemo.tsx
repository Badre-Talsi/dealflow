"use client";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Tilt } from "./Tilt";

type Props = { t: Dictionary["redaction"] };

/** Odd-indexed segments are the sensitive (source) or generalised (blind) spans. */
function Segments({ parts, mode }: { parts: string[]; mode: "source" | "blind" }) {
  return (
    <p className="text-[15px] leading-7 text-ink-800">
      {parts.map((p, i) =>
        i % 2 === 0 ? (
          <span key={i}>{p}</span>
        ) : mode === "source" ? (
          <mark key={i} className="rounded-sm bg-danger/10 px-0.5 text-danger underline decoration-danger/40 decoration-dotted underline-offset-4">{p}</mark>
        ) : (
          <mark key={i} className="rounded-sm bg-brass-soft px-0.5 text-ink-900">{p}</mark>
        ),
      )}
    </p>
  );
}

export function RedactionDemo({ t }: Props) {
  const [mode, setMode] = useState<"source" | "blind">("source");
  const sevColor: Record<number, string> = { 0: "bg-danger", 1: "bg-danger", 2: "bg-danger", 3: "bg-warning", 4: "bg-muted" };
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <Tilt max={3} className="scan-doc rounded-xl border border-line bg-white p-5 shadow-[0_30px_80px_-40px_rgb(10_22_40/0.35)] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Document version" className="inline-flex rounded-lg bg-mist p-1 text-[13px]">
            {(["source", "blind"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 transition ${mode === m ? "bg-white font-medium text-ink-900 shadow-sm" : "text-muted hover:text-ink-900"}`}
              >
                {m === "source" ? t.original : t.blind}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{t.fictional}</span>
        </div>
        <div key={mode} className="min-h-[150px] animate-[fadein_.4s_ease]">
          <Segments parts={mode === "source" ? t.sourceText[0] : t.blindText[0]} mode={mode} />
        </div>
      </Tilt>
      <aside className="rounded-xl border border-line bg-white p-5">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{t.findingsTitle}</div>
        <ul className="mt-3 space-y-2.5">
          {t.findings.map((f, i) => (
            <li key={f.label} className="flex items-center gap-2.5 text-[13px]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sevColor[i]}`} />
              <span className={mode === "blind" ? "text-muted line-through decoration-ink-900/30" : ""}>{f.label}</span>
              <span className="ml-auto text-[11px] text-muted">{f.sev}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-lg bg-mist p-3 text-[12px] leading-5 text-ink-800">
          <span className="font-medium">{t.approval}</span>
        </div>
        <p className="mt-3 text-[11.5px] leading-5 text-muted">{t.disclaimer}</p>
      </aside>
    </div>
  );
}
