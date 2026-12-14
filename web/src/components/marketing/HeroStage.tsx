"use client";
import { useEffect, useRef } from "react";

/**
 * Hero stage: a WebGL night city (see three/cityScene.ts) with floating, partially redacted deal
 * cards. Reacts to pointer and scroll, pauses off-screen and renders a single still frame when the
 * visitor prefers reduced motion. All card data is fictional.
 */
export type HeroCards = {
  fictional: string;
  teaser: { tag: string; title: string; rows: [string, string][]; owner: string; address: string; status: string };
  mandate: { tag: string; title: string; days: string; bar: number };
  match: { tag: string; title: string; score: number; reasons: string[] };
};

export function HeroStage({ cards }: { cards: HeroCards }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current, stage = stageRef.current;
    if (!canvas || !stage) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false, raf = 0, visible = true;
    let cleanup = () => {};

    // three.js is loaded on demand so it never blocks the first paint of the copy.
    import("./three/cityScene").then(({ createCityScene }) => {
      if (disposed) return;
      let scene: ReturnType<typeof createCityScene>;
      try {
        scene = createCityScene(canvas, { reduced, labelsRoot: labelsRef.current, labels: ["H-09", "R-12", "O-07", "L-03", "M-04"] });
      } catch {
        stage.dataset.webgl = "off"; // no WebGL: the gradient background remains
        return;
      }
      stage.dataset.webgl = "on";
      const t0 = performance.now();
      const onMove = (e: PointerEvent) => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2, y = (e.clientY / window.innerHeight - 0.5) * 2;
        scene.setPointer(x, y);
        stage.style.setProperty("--mx", x.toFixed(3));
        stage.style.setProperty("--my", y.toFixed(3));
      };
      const onScroll = () => scene.setScroll(window.scrollY / Math.max(1, stage.offsetHeight));
      const loop = (now: number) => {
        const t = (now - t0) / 1000;
        if (visible) { scene.setGrow(t * 1.15); scene.render(t + 6); }
        raf = requestAnimationFrame(loop);
      };
      const ro = new ResizeObserver(() => { scene.resize(); if (reduced) scene.render(12); });
      ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
      io.observe(canvas);
      if (reduced) scene.render(12);
      else {
        raf = requestAnimationFrame(loop);
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
      }
      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        scene.dispose();
      };
    });
    return () => { disposed = true; cleanup(); };
  }, []);

  const c = cards;
  return (
    <div ref={stageRef} className="hero-stage pointer-events-none absolute inset-0" aria-hidden="true">
      <canvas ref={canvasRef} className="hero-canvas absolute inset-0 h-full w-full" />
      <div ref={labelsRef} className="absolute inset-0 overflow-hidden max-lg:hidden" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#060e1a_0%,rgba(6,14,26,0.92)_30%,rgba(6,14,26,0.25)_60%,rgba(6,14,26,0)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(6,14,26,0.92)_0%,rgba(6,14,26,0.7)_50%,rgba(6,14,26,0)_78%)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-ink-950" />

      {/* Floating deal cards (desktop) */}
      <div className="deal-cards absolute right-[3%] top-[17%] hidden w-[340px] xl:right-[6%] lg:block">
        <div className="deal-card float-slow" style={{ ["--d" as string]: "60px" }}>
          <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.1em] text-brass"><span>{c.teaser.tag}</span><span className="font-mono normal-case tracking-normal text-muted-dark">{c.fictional}</span></div>
          <div className="mt-2 font-display text-[22px] leading-tight text-paper">{c.teaser.title}</div>
          <dl className="mt-3 grid gap-1.5 text-[12px]">
            {c.teaser.rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted-dark">{k}</dt><dd className="text-paper">{v}</dd></div>)}
            <div className="flex justify-between gap-4"><dt className="text-muted-dark">{c.teaser.owner}</dt><dd><span className="inline-block h-2.5 w-24 rounded-[2px] bg-paper/85" /></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-dark">{c.teaser.address}</dt><dd><span className="inline-block h-2.5 w-28 rounded-[2px] bg-paper/85" /></dd></div>
          </dl>
          <div className="mt-3 flex items-center gap-2 border-t border-line-dark pt-2.5 text-[11px] text-muted-dark"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{c.teaser.status}</div>
        </div>
        <div className="deal-card float-slower ml-24 mt-4 w-[250px]" style={{ ["--d" as string]: "110px" }}>
          <div className="text-[10.5px] uppercase tracking-[0.1em] text-brass">{c.mandate.tag}</div>
          <div className="mt-1.5 flex items-baseline justify-between"><span className="text-[13.5px] text-paper">{c.mandate.title}</span><span className="font-mono text-[12px] text-warning">{c.mandate.days}</span></div>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line-dark"><div className="h-full rounded-full bg-brass" style={{ width: `${c.mandate.bar}%` }} /></div>
        </div>
        <div className="deal-card float-slow -ml-10 mt-4 w-[290px]" style={{ ["--d" as string]: "30px" }}>
          <div className="flex items-center justify-between"><span className="text-[10.5px] uppercase tracking-[0.1em] text-brass">{c.match.tag}</span><span className="font-mono text-[20px] text-paper">{c.match.score}</span></div>
          <div className="mt-1 text-[13px] text-paper">{c.match.title}</div>
          <div className="mt-2 flex flex-wrap gap-1">{c.match.reasons.map((r) => <span key={r} className="rounded border border-line-dark px-1.5 py-0.5 text-[10.5px] text-muted-dark">✓ {r}</span>)}</div>
        </div>
      </div>
    </div>
  );
}
