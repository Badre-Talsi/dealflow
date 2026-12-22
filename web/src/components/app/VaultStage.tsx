"use client";
import { useEffect, useRef } from "react";

/** Event the sign-in forms dispatch so the vault can react: key | unlock | lock. */
export const VAULT_EVENT = "df:vault";
export function vaultSignal(sig: "key" | "unlock" | "lock") {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(VAULT_EVENT, { detail: sig }));
}

export function VaultStage({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false, raf = 0, visible = false, started = false;
    let cleanup = () => {};
    const start = () => { if (started) return; started = true; import("./three/vaultScene").then(({ createVaultScene }) => {
      if (disposed) return;
      let scene: ReturnType<typeof createVaultScene>;
      try { scene = createVaultScene(canvas, { reduced }); } catch { return; }
      wrap.dataset.webgl = "on";
      const t0 = performance.now();
      const onSignal = (e: Event) => { scene.signal((e as CustomEvent).detail); if (reduced) scene.render(0); };
      const onMove = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
      const loop = (now: number) => { if (visible) scene.render((now - t0) / 1000); raf = requestAnimationFrame(loop); };
      const ro = new ResizeObserver(() => { scene.resize(); scene.render((performance.now() - t0) / 1000); });
      ro.observe(canvas);
      window.addEventListener(VAULT_EVENT, onSignal);
      if (!reduced) {
        window.addEventListener("pointermove", onMove, { passive: true });
        raf = requestAnimationFrame(loop);
      } else scene.render(0);
      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect();
        window.removeEventListener(VAULT_EVENT, onSignal);
        window.removeEventListener("pointermove", onMove);
        scene.dispose();
      };
    }).catch(() => {}); }; // the still image stays in place
    // Load and animate only near/inside the viewport.
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }, { rootMargin: "250px 0px" });
    io.observe(wrap);
    return () => { disposed = true; io.disconnect(); cleanup(); };
  }, []);

  return (
    <div ref={wrapRef} className={`vault-stage ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="relative h-full w-full" />
      <img src="/media/vault.webp" alt="" loading="lazy" className="vault-still" />
    </div>
  );
}
