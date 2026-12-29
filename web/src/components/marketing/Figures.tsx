"use client";
import { useEffect, useRef, useState } from "react";
import type { HomeCopy } from "@/i18n/home";

/** Line figures by Hairline (MIT). The library is requested when the figure is about to come into view. */
function useFigure(kind: "riffle" | "vault", options: { theme: "light" | "dark"; intensity: number; label: string }, onRead?: (text: string) => void) {
  const box = useRef<HTMLDivElement>(null), read = useRef(onRead), { theme, intensity, label } = options;
  useEffect(() => { read.current = onRead; });
  useEffect(() => {
    let figure: { destroy(): void } | null = null, gone = false;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || !box.current) return;
      watch.disconnect();
      import("@lucasmarkes/hairline").then((h) => { if (!gone && box.current) figure = h[kind](box.current, { theme, intensity, label, play: true, onRead: (x) => read.current?.(x) }); }).catch(() => {});
    }, { rootMargin: "500px" });
    watch.observe(box.current!);
    return () => { gone = true; watch.disconnect(); figure?.destroy(); };
  }, [kind, theme, intensity, label]);
  return box;
}

/** Tray with the eight papers. The caption names the one that stands up. */
export function PapersFigure({ t }: { t: Pick<HomeCopy["papers"], "figure" | "rest" | "restBody" | "list"> }) {
  const [on, setOn] = useState(-1);
  const box = useFigure("riffle", { theme: "light", intensity: 0.7, label: t.figure }, (x) => { const n = parseInt(x, 10); setOn(Number.isNaN(n) ? -1 : n - 1); });
  const doc = t.list[on];
  return (
    <div className="figure figure-papers">
      <div ref={box} />
      <p><b>{doc ? doc[0] : t.rest}</b><br /><span className={doc?.[2] ? "text-wax font-semibold" : "text-muted"}>{doc ? doc[1] : t.restBody}</span></p>
    </div>
  );
}

export function VaultFigure({ label }: { label: string }) {
  const box = useFigure("vault", { theme: "dark", intensity: 0.6, label });
  return <div className="figure figure-vault" data-theme="dark"><div ref={box} /></div>;
}
