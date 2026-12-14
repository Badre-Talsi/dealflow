"use client";
import { useEffect, useRef } from "react";
import type { Dictionary } from "@/i18n/dictionaries";

/**
 * The four disclosure levels as stacked 3D plates. They separate as the section scrolls into view;
 * each deeper level redacts less. Data is fictional.
 */
export function DisclosureStack({ t }: { t: Dictionary["security"]["stack"] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = reduced ? 1 : Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.9)));
      el.style.setProperty("--sp", p.toFixed(3));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, []);

  return (
    <div ref={ref} className="disclosure-stack relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[500px]" aria-label={t.levels.join(" · ")}>
      <div className="disclosure-scene">
        {t.levels.map((name, i) => {
          const visible = i + 2; // level 1 shows 2 fields, level 4 shows all 5
          const top = i === t.levels.length - 1;
          return (
            <div key={name} className="disclosure-plate" style={{ ["--i" as string]: i }}>
              <div className={`h-full rounded-xl border p-5 ${top ? "border-brass/60 bg-white" : "border-line bg-white/95"}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-brass">{t.level} {i + 1}</span>
                  <span className="text-[10.5px] text-muted">{t.fictional}</span>
                </div>
                <div className="mt-1 text-[15px] font-medium text-ink-900">{name}</div>
                <dl className="mt-3 grid gap-1.5 text-[11.5px]">
                  {t.fields.map(([k, v], f) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-muted">{k}</dt>
                      <dd>{f < visible ? <span className="text-ink-900">{v}</span> : <span className="inline-block h-2.5 w-24 rounded-[2px] bg-ink-900" />}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
