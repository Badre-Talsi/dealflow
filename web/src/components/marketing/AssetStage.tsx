"use client";
import { useEffect, useRef, useState } from "react";
import { useScene } from "./three/useScene";
import type { SiteCopy } from "@/i18n/site";

const LEVELS = 4;
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Hero and disclosure sequence. One pinned 3D scene: the sealed building opens level by level while
 * the asset file on the left uncovers the same data. A still image sits behind the canvas, so the
 * section is never empty if WebGL or the network fails.
 */
export function AssetStage({ t, lang }: { t: SiteCopy["stage"]; lang: string }) {
  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(0);
  const [still, setStill] = useState(false); // true when 3D is not available: stills follow the levels

  // Scroll position in level units (0..4) with a rest on each level.
  const progress = () => {
    const el = wrapRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))) * (LEVELS + 0.45);
    const i = Math.min(LEVELS, Math.floor(f));
    return i === LEVELS ? LEVELS : i + ease(0.12, 0.82, f - i);
  };
  useScene(canvasRef, () => import("./three/assetScene").then((m) => m.createAssetScene), { progress, onFail: () => setStill(true) });

  useEffect(() => {
    let raf = 0;
    const update = () => { raf = 0; setLevel(Math.round(progress())); };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);

  const go = (n: number) => {
    const el = wrapRef.current;
    if (!el) return;
    window.scrollTo({ top: el.offsetTop + ((n - 0.02) / (LEVELS + 0.45)) * (el.offsetHeight - window.innerHeight) + (n ? 8 : 0), behavior: "smooth" });
  };

  return (
    <>
    <section ref={wrapRef} className="stage" data-tone={level >= LEVELS ? "day" : "night"} data-level={level}>
      <div className="stage-pin">
        <picture>
          <source media="(max-width: 1023px)" srcSet="/media/asset-0-mobile.webp" />
          <img src="/media/asset-0.webp" alt="" className="stage-still" fetchPriority="high" />
        </picture>
        {still && [1, 2, 3, 4].map((n) => (
          <picture key={n}>
            <source media="(max-width: 1023px)" srcSet={`/media/asset-${n}-mobile.webp`} />
            <img src={`/media/asset-${n}.webp`} alt="" className="stage-still stage-still-step" data-on={level >= n} />
          </picture>
        ))}
        <canvas ref={canvasRef} className="fade-canvas absolute inset-0 h-full w-full" aria-hidden="true" />
        <div className="stage-scrim" aria-hidden="true" />

        <div className="stage-inner">
          {/* Opening */}
          <div className="stage-panel" data-on={level === 0} inert={level !== 0}>
            <h1 className="font-display text-[clamp(2.75rem,5.6vw,5.4rem)] leading-[0.98] tracking-[-0.02em] text-balance">{t.title}</h1>
            <p className="mt-6 max-w-[33em] text-[16.5px] leading-7 text-paper/80 lg:mt-8 lg:text-[18px] lg:leading-8">{t.sub}</p>
            <div className="mt-7 flex flex-wrap gap-3 lg:mt-10">
              <a href="#demo" className="btn btn-brass">{t.demo}</a>
              <button type="button" onClick={() => go(1)} className="btn btn-ghost">{t.open}</button>
            </div>
          </div>

          {/* Disclosure levels */}
          <div className="stage-panel" data-on={level > 0} inert={level === 0}>
            <ol className="stage-steps" aria-label={t.levelsLabel}>
              {t.levels.map((l, i) => (
                <li key={l.name}>
                  <button type="button" onClick={() => go(i + 1)} aria-current={level === i + 1 ? "step" : undefined} data-done={level > i}>
                    <span className="sr-only">{t.level} {i + 1}: {l.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="stage-copy">
              {t.levels.map((l, i) => (
                <div key={l.name} data-on={level === i + 1}>
                  <p className="stage-kicker">{t.level} {i + 1} {t.of} {LEVELS}</p>
                  <h2 className="mt-2 font-display text-[clamp(2.1rem,3.6vw,3.4rem)] leading-[1.02] tracking-[-0.015em]">{l.name}</h2>
                  <p className="stage-body mt-3 max-w-[29em] text-[15.5px] leading-[1.6] lg:mt-4 lg:text-[17px]">{l.body}</p>
                </div>
              ))}
            </div>
            <dl className="file" aria-label={t.file.title}>
              <div className="file-head"><span>{t.file.title}</span><span>{t.file.fictional}</span></div>
              {t.file.rows.map((r) => (
                <div key={r.k} className="file-row" data-open={level >= r.level}>
                  <dt>{r.k}</dt>
                  <dd><span>{r.v}</span></dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <p className="stage-note" data-on={level === LEVELS}>{t.note} <a href={`/${lang}/seguridad`}>{t.noteLink}</a></p>
      </div>
    </section>
    <p className="bg-[#e9e7e1] px-5 pb-10 pt-6 text-[15px] leading-6 text-ink-800 sm:px-8 lg:hidden">{t.note} <a href={`/${lang}/seguridad`} className="underline underline-offset-4">{t.noteLink}</a></p>
    </>
  );
}
