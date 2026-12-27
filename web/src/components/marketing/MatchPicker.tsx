"use client";
import { useState } from "react";
import type { SiteCopy } from "@/i18n/site";
import type { SampleAsset } from "@/lib/sample-matching";

/** Pick an asset and read who fits. The scores arrive already calculated with the application's own rules. */
export function MatchPicker({ t, assets }: { t: SiteCopy["cross"]; assets: SampleAsset[] }) {
  const [on, setOn] = useState(0);
  return (
    <div className="split">
      <div>
        <h2 className="h-display">{t.title}</h2>
        <p className="lead mt-5">{t.body}</p>
        <div className="mt-7 grid gap-2" role="group" aria-label={t.pick}>
          {assets.map((a, i) => (
            <button key={a.id} type="button" aria-pressed={i === on} onClick={() => setOn(i)} className="pick"><span>{a.name}</span><b className="whitespace-nowrap tabular-nums">{a.price}</b></button>
          ))}
        </div>
        <p className="mt-4 text-[15px]">{t.note}</p>
      </div>
      <div aria-live="polite">
        {assets[on].matches.map((m) => (
          <article key={m.name} className="grid grid-cols-[62px_minmax(0,1fr)] gap-3 border-t-2 border-ink-900 py-6 sm:grid-cols-[92px_minmax(0,1fr)] sm:gap-5" data-testid="sample-match">
            <div className="text-[32px] font-semibold leading-none tracking-[-.02em] sm:text-[44px]">{m.score}<small className="mt-1 block text-[14px] font-normal">{t.of100}</small></div>
            <div>
              <h3 className="text-[20px] font-semibold leading-tight">{m.name}{m.near && <span className="ml-2.5 whitespace-nowrap text-[14px] font-semibold text-wax">{t.near}</span>}</h3>
              <ul className="reasons">{m.reasons.map((r) => <li key={r.text} data-ok={r.ok}><span className="sr-only">{r.ok ? t.fits : t.fails}: </span>{r.text}</li>)}</ul>
              <p className="mt-3 text-[14px] text-muted">{m.source}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
