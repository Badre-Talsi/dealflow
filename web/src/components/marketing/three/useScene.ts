"use client";
import { useEffect, type RefObject } from "react";

export type SceneApi = {
  resize(): void;
  render(t: number): void;
  dispose(): void;
  setPointer?(x: number, y: number): void;
  setProgress?(p: number): void;
};

type Factory = (canvas: HTMLCanvasElement, opts: { reduced: boolean; labelsRoot: HTMLElement | null }) => SceneApi;

/**
 * Mounts a three.js scene lazily: the module is fetched when the canvas comes near the viewport,
 * rendering pauses while it is off-screen, and reduced-motion visitors get frames only on scroll.
 * `progress` (optional) returns 0..1 for scroll-driven scenes.
 */
export function useScene(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  load: () => Promise<Factory>,
  opts: { labelsRef?: RefObject<HTMLElement | null>; progress?: () => number; onReady?: (api: SceneApi) => void; onFail?: () => void } = {},
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false, started = false, raf = 0, visible = false;
    let cleanup = () => {};

    const start = () => {
      if (started) return;
      started = true;
      // A blocked or dropped file must not leave the section empty: retry before giving up.
      const attempt = (n: number): Promise<Factory> => load().catch((e) => {
        if (n <= 0 || disposed) throw e;
        return new Promise<void>((ok) => setTimeout(ok, 1500)).then(() => attempt(n - 1));
      });
      attempt(3).then((factory) => {
        if (disposed) return;
        const api = factory(canvas, { reduced, labelsRoot: opts.labelsRef?.current ?? null }); // throws without WebGL
        canvas.dataset.webgl = "on";
        opts.onReady?.(api);
        const t0 = performance.now();
        const frame = () => {
          if (opts.progress) api.setProgress?.(opts.progress());
          api.render((performance.now() - t0) / 1000);
        };
        // Computers without usable graphics acceleration: stop the scene and show the light version instead.
        const forced = new URLSearchParams(window.location.search).has("3d");
        let last = 0, seen = 0, slow = 0;
        const tooSlow = () => {
          const now = performance.now(), dt = now - last; last = now;
          if (forced || dt > 1500 || ++seen < 8) return false;
          slow = dt > 75 ? slow + 1 : Math.max(0, slow - 1);
          return slow >= 12;
        };
        const giveUp = () => { cleanup(); cleanup = () => {}; canvas.dataset.webgl = "off"; opts.onFail?.(); };
        const onLost = (e: Event) => { e.preventDefault(); giveUp(); };
        canvas.addEventListener("webglcontextlost", onLost);
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible) { last = 0; return; }
          if (last === 0) last = performance.now(); else if (tooSlow()) { giveUp(); return; }
          frame();
        };
        const onMove = (e: PointerEvent) => api.setPointer?.((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
        const onScroll = () => { if (visible) frame(); };
        const ro = new ResizeObserver(() => { api.resize(); frame(); });
        ro.observe(canvas);
        if (reduced) window.addEventListener("scroll", onScroll, { passive: true });
        else {
          raf = requestAnimationFrame(loop);
          window.addEventListener("pointermove", onMove, { passive: true });
        }
        cleanup = () => {
          canvas.removeEventListener("webglcontextlost", onLost);
          cancelAnimationFrame(raf); ro.disconnect();
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("pointermove", onMove);
          api.dispose();
        };
      }).catch(() => { canvas.dataset.webgl = "off"; if (!disposed) opts.onFail?.(); });
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    }, { rootMargin: "300px 0px" });
    io.observe(canvas);
    return () => { disposed = true; io.disconnect(); cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
