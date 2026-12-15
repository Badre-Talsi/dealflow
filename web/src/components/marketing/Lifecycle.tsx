"use client";
import { useEffect, useRef, useState } from "react";
import { useScene } from "./three/useScene";

type Stage = { k: string; title: string; body: string; soon?: boolean };

/**
 * Deal lifecycle as a scroll-driven 3D corridor: the section is pinned while the visitor scrolls,
 * a brass orb travels through one gate per stage and the stage list on the left follows it.
 */
export function Lifecycle({ stages, soon }: { stages: Stage[]; soon: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const progress = () => {
    const el = wrapRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
  };

  useScene(canvasRef, () => import("./three/corridorScene").then((m) => (c, o) => m.createCorridorScene(c, { ...o, stages, soonLabel: soon })), { labelsRef, progress });

  useEffect(() => {
    let raf = 0;
    const update = () => { raf = 0; setActive(Math.min(stages.length - 1, Math.floor(progress() * stages.length))); };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    raf = requestAnimationFrame(update);
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [stages.length]);

  const s = stages[active];
  return (
    <div ref={wrapRef} className="relative h-[230vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvasRef} className="fade-canvas absolute inset-0 h-full w-full" aria-hidden="true" />
        <div ref={labelsRef} className="pointer-events-none absolute inset-0 max-md:hidden" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink-950 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[46%] bg-gradient-to-r from-ink-950 via-ink-950/80 to-transparent lg:block" />

        {/* Stage list (desktop) */}
        <div className="relative mx-auto hidden h-full max-w-[1200px] items-center px-6 lg:flex">
          <ol className="w-[380px] space-y-1">
            {stages.map((st, i) => {
              const on = i === active, done = i < active;
              return (
                <li key={st.k} className={`rounded-lg border px-4 py-3 transition-all duration-500 ${on ? "border-brass/50 bg-ink-900/80 backdrop-blur" : "border-transparent"}`}>
                  <div className="flex items-center gap-3">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[10.5px] transition-colors duration-500 ${on || done ? "border-brass bg-brass text-ink-950" : "border-line-dark text-muted-dark"}`}>{st.k}</span>
                    <span className={`text-[15px] transition-colors duration-500 ${on ? "text-paper" : done ? "text-paper/70" : "text-muted-dark/70"}`}>{st.title}</span>
                    {st.soon && <span className="ml-auto rounded border border-line-dark px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.08em] text-muted-dark">{soon}</span>}
                  </div>
                  <div className={`grid transition-all duration-500 ${on ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <p className="overflow-hidden pl-10 text-[13.5px] leading-6 text-muted-dark">{st.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Current stage (mobile) */}
        <div className="absolute inset-x-4 bottom-6 rounded-xl border border-brass/40 bg-ink-900/85 p-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brass font-mono text-[10.5px] text-ink-950">{s.k}</span>
            <span className="text-[15px] text-paper">{s.title}</span>
            <span className="ml-auto font-mono text-[11px] text-muted-dark">{active + 1}/{stages.length}</span>
          </div>
          <p className="mt-2 text-[13.5px] leading-6 text-muted-dark">{s.body}</p>
          {s.soon && <span className="mt-2 inline-block rounded border border-line-dark px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-muted-dark">{soon}</span>}
          <div className="mt-3 h-0.5 overflow-hidden rounded bg-line-dark"><div className="h-full bg-brass transition-[width] duration-300" style={{ width: `${((active + 1) / stages.length) * 100}%` }} /></div>
        </div>
      </div>
    </div>
  );
}
