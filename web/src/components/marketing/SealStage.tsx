"use client";
import { useRef } from "react";
import { useScene } from "./three/useScene";

/** Wax seal bearing the Lacrion mark, struck in brass-toned wax and turned by the pointer. */
export function SealStage({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useScene(ref, () => import("./three/sealScene").then((m) => m.createSealScene));
  return <div className={`relative ${className}`} aria-hidden="true"><canvas ref={ref} className="fade-canvas absolute inset-0 h-full w-full" />
      <img src="/media/seal.webp" alt="" loading="lazy" className="canvas-still" /></div>;
}
