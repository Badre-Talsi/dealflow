"use client";
import { useEffect, useRef } from "react";

/**
 * "Today's patchwork": the tools a broker juggles float scattered in 3D, then fall into a single
 * ordered stack — the Dealflow workspace — as the visitor scrolls.
 */
const SCATTER = [
  [-150, -95, 120, -28, 18], [140, -120, -60, 22, -30], [-170, 60, -140, 14, 35],
  [160, 80, 90, -18, -22], [-20, -150, 40, 32, 10], [30, 140, -100, -26, 28],
];

export function ToolScatter({ tools, label }: { tools: string[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = reduced ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.85 - r.top) / (window.innerHeight * 0.6)));
      el.style.setProperty("--sp", (p * p * (3 - 2 * p)).toFixed(3));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, []);

  return (
    <div ref={ref} className="tool-scatter relative mx-auto h-[380px] w-full max-w-[460px]">
      <div className="tool-scene">
        {tools.map((x, i) => {
          const [sx, sy, sz, rx, rz] = SCATTER[i % SCATTER.length];
          const ty = (i - (tools.length - 1) / 2) * 44;
          return (
            <div
              key={x}
              className="tool-chip"
              style={{ ["--sx" as string]: `${sx}px`, ["--sy" as string]: `${sy}px`, ["--sz" as string]: `${sz}px`, ["--rx" as string]: `${rx}deg`, ["--rz" as string]: `${rz}deg`, ["--ty" as string]: `${ty}px` }}
            >
              <span className="tool-x" aria-hidden="true">×</span>
              <span className="tool-name">{x}</span>
              <span className="tool-ok" aria-hidden="true">✓</span>
            </div>
          );
        })}
        <div className="tool-frame" aria-hidden="true"><span>{label}</span></div>
      </div>
    </div>
  );
}
