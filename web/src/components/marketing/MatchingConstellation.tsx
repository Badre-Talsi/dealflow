"use client";
import { useEffect, useRef } from "react";
import { useScene, type SceneApi } from "./three/useScene";

export const MATCH_EVENT = "df:match";

/** 3D view of the matching: asset at the centre, best-fit investors linked by score. */
export function MatchingConstellation({ matches }: { matches: { name: string; score: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<(SceneApi & { focus?: (i: number | null) => void }) | null>(null);
  useScene(canvasRef, () => import("./three/constellationScene").then((m) => (c, o) => m.createConstellationScene(c, { ...o, matches })), {
    labelsRef,
    onReady: (api) => { apiRef.current = api; },
  });
  useEffect(() => {
    const on = (e: Event) => apiRef.current?.focus?.((e as CustomEvent<number | null>).detail);
    window.addEventListener(MATCH_EVENT, on);
    return () => window.removeEventListener(MATCH_EVENT, on);
  }, []);
  return (
    <div className="relative h-[320px] sm:h-[380px]" aria-hidden="true">
      <canvas ref={canvasRef} className="optional fade-canvas absolute inset-0 h-full w-full" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}
