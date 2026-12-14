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
  opts: { labelsRef?: RefObject<HTMLElement | null>; progress?: () => number; onReady?: (api: SceneApi) => void } = {},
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
      load().then((factory) => {
        if (disposed) return;
        let api: SceneApi;
        try { api = factory(canvas, { reduced, labelsRoot: opts.labelsRef?.current ?? null }); } catch { return; }
        canvas.dataset.webgl = "on";
        opts.onReady?.(api);
        const t0 = performance.now();
        const frame = () => {
          if (opts.progress) api.setProgress?.(opts.progress());
          api.render((performance.now() - t0) / 1000);
        };
        const loop = () => { if (visible) frame(); raf = requestAnimationFrame(loop); };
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
          cancelAnimationFrame(raf); ro.disconnect();
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("pointermove", onMove);
          api.dispose();
        };
      });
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
