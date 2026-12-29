"use client";
import { useState, type CSSProperties } from "react";
import type { HomeCopy } from "@/i18n/home";
import { dec, millions, snapshot, type AssetId, type Stress } from "@/lib/sample-portfolio";

const RANGE = { rent: [30, 1], rate: [3, 0.25], yields: [2, 0.1] } as const;

/** Three assumptions the visitor can move, and what they do to the whole portfolio. */
export function BadYear({ lang, t, names }: { lang: string; t: HomeCopy["badYear"]; names: Record<AssetId, string> }) {
  const { verdict } = t;
  const [s, setS] = useState<Stress>({ rent: 15, rate: 1, yields: 0 });
  const calm = snapshot(), now = snapshot(s);
  const shown = { rent: `${s.rent} %`, rate: `${s.rate ? "+" : ""}${dec(s.rate, lang, 2)} ${t.points}`, yields: `${s.yields ? "+" : ""}${dec(s.yields, lang)} ${t.points}` };
  const ltv = (x: typeof now) => (x.value ? `${dec((x.debt / x.value) * 100, lang, 0)} %` : "–");
  const rows: [string, string, string][] = [
    [t.rows.value, millions(calm.value, lang, 0), millions(now.value, lang, 0)], [t.rows.ltv, ltv(calm), ltv(now)],
    [t.rows.left, millions(calm.net - calm.interest, lang), millions(now.net - now.interest, lang)],
  ];
  const short = now.rows.filter((r) => r.net < r.interest).map((r) => names[r.id]);
  const tight = now.rows.map((r) => ({ id: r.id, k: r.net / r.interest })).sort((a, b) => a.k - b.k)[0];
  return (
    <div className="pair pair-top">
      <div>
        <h2 className="h-section">{t.h}</h2><p className="lead mt-5">{t.p}</p>
        {(Object.keys(RANGE) as (keyof Stress)[]).map((k) => (
          <label key={k} className="slider">{t.sliders[k]} <span>{shown[k]}</span>
            <input type="range" min={0} max={RANGE[k][0]} step={RANGE[k][1]} value={s[k]} aria-valuetext={shown[k]} style={{ "--v": `${(s[k] / RANGE[k][0]) * 100}%` } as CSSProperties} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} />
          </label>
        ))}
      </div>
      <div>
        <dl className="figures">{rows.map(([k, a, b]) => <div key={k}><dt>{k}</dt><dd className="figures-before">{t.today} {a}</dd><dd>{b}</dd></div>)}</dl>
        <p className="verdict" aria-live="polite">
          {short.length
            ? <span className="text-wax">{`${short.length > 1 ? `${short.slice(0, -1).join(", ")} ${verdict.and} ${short.at(-1)}` : short[0]} ${short.length > 1 ? verdict.many : verdict.one}`}</span>
            : verdict.pass.replace("{name}", names[tight.id]).replace("{times}", dec(tight.k, lang))}
        </p>
        <p className="small">{t.note}</p>
      </div>
    </div>
  );
}
