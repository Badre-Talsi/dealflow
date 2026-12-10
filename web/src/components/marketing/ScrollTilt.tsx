"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Lays a panel back in 3D and brings it upright as it scrolls into view. */
export function ScrollTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.85)));
      const e = 1 - Math.pow(1 - p, 3);
      el.style.transform = `perspective(1600px) rotateX(${(1 - e) * 26}deg) scale(${0.9 + e * 0.1}) translateY(${(1 - e) * 40}px)`;
      el.style.opacity = String(0.35 + e * 0.65);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  return <div ref={ref} className="origin-top will-change-transform">{children}</div>;
}
