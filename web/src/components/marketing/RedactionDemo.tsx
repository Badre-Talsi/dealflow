"use client";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

type Props = { t: Dictionary["redaction"] };

/** Odd-indexed segments are the sensitive (source) or generalised (blind) spans. */
function Segments({ parts, mode }: { parts: string[]; mode: "source" | "blind" }) {
  return (
    <p className="text-[17px] leading-8 text-ink-800">
      {parts.map((p, i) =>
        i % 2 === 0 ? (
          <span key={i}>{p}</span>
        ) : mode === "source" ? (
          <mark key={i} className="bg-wax-soft px-0.5 text-wax underline decoration-danger/40 decoration-dotted underline-offset-4">{p}</mark>
        ) : (
          <mark key={i} className="rounded-sm bg-[#dfe6f1] px-0.5 text-ink-900">{p}</mark>
        ),
      )}
    </p>
  );
}

export function RedactionDemo({ t }: Props) {
  const [mode, setMode] = useState<"source" | "blind">("source");
  const sevColor: Record<number, string> = { 0: "bg-danger", 1: "bg-danger", 2: "bg-danger", 3: "bg-warning", 4: "bg-muted" };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="border-2 border-ink-900 bg-white p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="group" className="inline-flex border-2 border-ink-900 text-[15px]">
            {(["source", "blind"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-11 px-2.5 py-1 sm:px-4 ${mode === m ? "bg-ink-900 font-semibold text-white" : "hover:bg-mist"}`}
              >
                {m === "source" ? t.original : t.blind}
              </button>
            ))}
          </div>
          <span className="text-[13.5px] text-muted">{t.fictional}</span>
        </div>
        <div key={mode} className="min-h-[120px] animate-[fadein_.4s_ease]">
          <Segments parts={mode === "source" ? t.sourceText[0] : t.blindText[0]} mode={mode} />
        </div>
      </div>
      <aside className="border border-line bg-white p-5">
        <div className="text-[18px] font-semibold">{t.findingsTitle}</div>
        <ul className="mt-3 space-y-2.5">
          {t.findings.map((f, i) => (
            <li key={f.label} className="flex items-center gap-2.5 text-[15px]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sevColor[i]}`} />
              <span className={mode === "blind" ? "text-muted line-through decoration-ink-900/30" : ""}>{f.label}</span>
              <span className="ml-auto text-[13.5px] text-muted">{f.sev}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 bg-mist p-3 text-[14px] leading-6 text-ink-800">
          <span className="font-medium">{t.approval}</span>
        </div>
        <p className="mt-3 text-[13.5px] leading-5 text-muted">{t.disclaimer}</p>
      </aside>
    </div>
  );
}
