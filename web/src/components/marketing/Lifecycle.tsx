"use client";
import { useEffect, useRef, useState } from "react";

type Stage = { k: string; title: string; body: string; soon?: boolean };

/** Deal lifecycle timeline whose progress line fills as the visitor scrolls through it. */
export function Lifecycle({ stages, soon }: { stages: Stage[]; soon: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (reduced) { setP(1); return; }
      const r = el.getBoundingClientRect();
      const v = (window.innerHeight * 0.75 - r.top) / (r.height * 0.9);
      setP(Math.min(1, Math.max(0, v)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    raf = requestAnimationFrame(update);
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, []);
  const active = Math.floor(p * stages.length + 0.001);
  return (
    <div ref={ref} className="relative">
      <div className="absolute left-[15px] top-2 h-[calc(100%-16px)] w-px bg-line-dark lg:left-0 lg:top-[15px] lg:h-px lg:w-full" />
      <div className="absolute left-[15px] top-2 w-px bg-brass transition-[height] duration-150 lg:hidden" style={{ height: `calc(${p * 100}% - 16px)` }} />
      <div className="absolute left-0 top-[15px] hidden h-px bg-brass transition-[width] duration-150 lg:block" style={{ width: `${p * 100}%` }} />
      <ol className="relative grid gap-8 lg:grid-cols-8 lg:gap-4">
        {stages.map((s, i) => {
          const on = i < active || p >= 1;
          return (
            <li key={s.k} className="grid grid-cols-[32px_1fr] gap-4 lg:block">
              <span className={`flex h-[31px] w-[31px] items-center justify-center rounded-full border font-mono text-[11px] transition-colors duration-500 ${on ? "border-brass bg-brass text-ink-950" : "border-line-dark bg-ink-950 text-muted-dark"}`}>{s.k}</span>
              <div className={`transition-opacity duration-500 lg:mt-5 ${on ? "opacity-100" : "opacity-45"}`}>
                <h3 className="text-[15px] font-medium text-paper">{s.title}</h3>
                <p className="mt-1.5 text-[13px] leading-[1.55] text-muted-dark">{s.body}</p>
                {s.soon && <span className="mt-2 inline-block rounded border border-line-dark px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-muted-dark">{soon}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
