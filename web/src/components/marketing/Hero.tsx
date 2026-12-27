"use client";
import { useState } from "react";
import { Seal } from "./Seal";
import { SiteLink } from "./SiteLink";
import { Skyline } from "./Skyline";
import type { SiteCopy } from "@/i18n/site";

/** Opening: a fictional file that opens level by level. The reader decides who is looking at it. */
export function Hero({ t, lang }: { t: SiteCopy["stage"]; lang: string }) {
  const [level, setLevel] = useState(1);
  const open = level === t.levels.length - 1;
  return (
    <section className="hero bg-ink-950 text-paper">
      <Skyline level={level} />
      <div className="wrap hero-grid">
        <div>
          <h1 className="h-hero">{t.title}</h1>
          <p className="mt-6 max-w-[46ch] text-[18px] leading-[1.6] text-paper/90">{t.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#demo" className="btn btn-light">{t.demo}</a>
            <a href="#product" className="btn btn-ghost">{t.open}</a>
          </div>
        </div>
        <div className="sheet">
          <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-[23px] font-semibold">{t.file.title}</h2><span className="text-[14px] text-muted">{t.file.fictional}</span></div>
          <div className="levels" role="group" aria-label={t.levelsLabel}>
            {t.levels.map((l, i) => <button key={l.name} type="button" aria-pressed={i === level} onClick={() => setLevel(i)}>{l.name}</button>)}
          </div>
          <p className="my-3 min-h-[3.1em] text-[15px]" aria-live="polite">{t.levels[level].body}</p>
          <dl>
            {t.file.rows.map((r) => (
              <div key={r.k} className="sheet-row">
                <dt>{r.k}</dt>
                <dd>{r.level <= level + 1 ? r.v : <span className="covered" style={{ width: `${Math.max(6, r.v.length)}ch` }} role="img" aria-label={t.hidden} />}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-line pr-[118px] pt-3 text-[14px] leading-[1.5] text-muted">{t.note} <SiteLink href={`/${lang}/seguridad`} className="underline underline-offset-3">{t.noteLink}</SiteLink></p>
          <Seal broken={open} label={open ? t.sealOpen : t.sealClosed} className="hero-seal" />
        </div>
      </div>
    </section>
  );
}
