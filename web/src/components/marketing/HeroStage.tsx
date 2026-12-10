"use client";
import { useEffect, useRef } from "react";

/**
 * Hero stage: a fine-line 3D skyline drawn on a 2D canvas (no WebGL dependency), with floating,
 * partially redacted deal cards. Reacts to the pointer, pauses off-screen and renders a single
 * still frame when the visitor prefers reduced motion. All card data is fictional.
 */
export type HeroCards = {
  fictional: string;
  teaser: { tag: string; title: string; rows: [string, string][]; owner: string; address: string; status: string };
  mandate: { tag: string; title: string; days: string; bar: number };
  match: { tag: string; title: string; score: number; reasons: string[] };
};

type Box = { x: number; z: number; w: number; h: number; hot: boolean; label?: string };
type V3 = [number, number, number];

function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}

function buildCity(cols: number, rows: number): Box[] {
  const r = rng(7);
  const boxes: Box[] = [];
  const labels = ["H-01", "O-07", "R-12", "L-03", "H-09", "M-04"];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (i % 4 === 3 || j % 3 === 2) continue; // streets
    if (r() < 0.12) continue;
    const x = i - cols / 2 + 0.5, z = j - rows / 2 + 0.5;
    const centre = 1 - Math.min(1, Math.hypot(x / (cols / 2), z / (rows / 2)));
    const h = 0.4 + r() * 1.4 + Math.pow(centre, 1.6) * r() * 5.2;
    boxes.push({ x, z, w: 0.36 + r() * 0.06, h, hot: false });
  }
  // Mark a handful of mid/tall buildings as "off-market assets".
  const tall = boxes.map((b, i) => [b.h, i] as const).sort((a, b) => b[0] - a[0]);
  [1, 4, 8, 13, 19, 26].forEach((k, n) => { const b = boxes[tall[k]?.[1] ?? 0]; if (b) { b.hot = true; b.label = labels[n]; } });
  return boxes;
}

export function HeroStage({ cards }: { cards: HeroCards }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current, stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let w = 0, h = 0, dpr = 1, city: Box[] = [], raf = 0, visible = true, t0 = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      city = w < 700 ? buildCity(13, 9) : buildCity(21, 13);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
      const ang = -0.6 + t * 0.018 + mouse.x * 0.35;
      const R = w < 700 ? 21 : 23, H = 7.2 - mouse.y * 1.6;
      const cam: V3 = [Math.sin(ang) * R, H, Math.cos(ang) * R];
      const target: V3 = [0, 1.2, 0];
      const f0 = [target[0] - cam[0], target[1] - cam[1], target[2] - cam[2]];
      const fl = Math.hypot(f0[0], f0[1], f0[2]);
      const fw: V3 = [f0[0] / fl, f0[1] / fl, f0[2] / fl];
      const rl = Math.hypot(fw[2], fw[0]);
      const rt: V3 = [-fw[2] / rl, 0, fw[0] / rl];
      const up: V3 = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
      const focal = Math.max(w, h) * 0.95;
      const cx = w * (w < 700 ? 0.5 : 0.64), cy = h * (w < 700 ? 0.8 : 0.62);
      const proj = (p: V3): [number, number, number] => {
        const d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]];
        const z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
        const x = d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2];
        const y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
        return [cx + (x * focal) / z, cy - (y * focal) / z, z];
      };
      const fog = (z: number) => Math.max(0.08, Math.min(1, 1.25 - (z - 8) / 16));

      // Ground grid
      ctx.lineWidth = 1;
      const g = 12;
      for (let i = -g; i <= g; i += 1) {
        for (const [a, b] of [[[i, 0, -g], [i, 0, g]], [[-g, 0, i], [g, 0, i]]] as [V3, V3][]) {
          const p = proj(a), q = proj(b);
          if (p[2] < 0.5 || q[2] < 0.5) continue;
          ctx.strokeStyle = `rgba(148,163,184,${0.05 * fog((p[2] + q[2]) / 2)})`;
          ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
      }

      // Buildings, back to front (painter's algorithm)
      const sorted = city.map((b) => ({ b, d: (b.x - cam[0]) ** 2 + (b.z - cam[2]) ** 2 })).sort((a, b) => b.d - a.d);
      const tops: { b: Box; p: [number, number, number] }[] = [];
      for (const { b } of sorted) {
        const s = b.w;
        const x0 = b.x - s, x1 = b.x + s, z0 = b.z - s, z1 = b.z + s, y1 = b.h;
        const faces: V3[][] = [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]];
        if (cam[0] > x1) faces.push([[x1, 0, z0], [x1, 0, z1], [x1, y1, z1], [x1, y1, z0]]);
        if (cam[0] < x0) faces.push([[x0, 0, z0], [x0, 0, z1], [x0, y1, z1], [x0, y1, z0]]);
        if (cam[2] > z1) faces.push([[x0, 0, z1], [x1, 0, z1], [x1, y1, z1], [x0, y1, z1]]);
        if (cam[2] < z0) faces.push([[x0, 0, z0], [x1, 0, z0], [x1, y1, z0], [x0, y1, z0]]);
        const centre = proj([b.x, y1, b.z]);
        if (centre[2] < 0.5) continue;
        const a = fog(centre[2]);
        const line = b.hot ? `rgba(198,160,104,${0.85 * a})` : `rgba(148,163,184,${0.42 * a})`;
        faces.forEach((face, fi) => {
          const pts = face.map(proj);
          ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
          ctx.fillStyle = fi === 0 ? (b.hot ? "#1a2232" : "#0d1b2e") : "#081321";
          ctx.fill();
          ctx.strokeStyle = line; ctx.stroke();
          // Floor lines on side faces
          if (fi > 0 && b.h > 1.2) {
            ctx.strokeStyle = b.hot ? `rgba(198,160,104,${0.28 * a})` : `rgba(148,163,184,${0.09 * a})`;
            ctx.beginPath();
            for (let y = 0.32; y < b.h - 0.1; y += 0.32) {
              const p = proj([face[0][0], y, face[0][2]]), q = proj([face[1][0], y, face[1][2]]);
              ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
            }
            ctx.stroke();
          }
        });
        if (b.hot) tops.push({ b, p: centre });
      }

      // Deal-flow arcs between flagged assets
      ctx.setLineDash([3, 6]);
      ctx.lineDashOffset = -t * 12;
      for (let i = 0; i < tops.length; i++) {
        const A = tops[i].b, B = tops[(i + 2) % tops.length].b;
        ctx.strokeStyle = "rgba(198,160,104,0.38)";
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const u = k / 24;
          const p = proj([A.x + (B.x - A.x) * u, A.h + (B.h - A.h) * u + Math.sin(Math.PI * u) * 2.4, A.z + (B.z - A.z) * u]);
          if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Beacons + redacted labels
      ctx.font = "500 10px ui-monospace, SFMono-Regular, monospace";
      tops.forEach(({ b, p }, i) => {
        const pulse = reduced ? 0.5 : (Math.sin(t * 1.6 + i) + 1) / 2;
        ctx.fillStyle = "#d4b27f";
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(212,178,127,${0.55 * (1 - pulse)})`;
        ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pulse * 10, 0, Math.PI * 2); ctx.stroke();
        if (w >= 700 && b.label) {
          const lx = p[0] + 10, ly = p[1] - 14;
          ctx.strokeStyle = "rgba(212,178,127,0.5)";
          ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(lx, ly + 4); ctx.stroke();
          ctx.fillStyle = "rgba(212,178,127,0.95)"; ctx.fillText(b.label, lx + 2, ly);
          ctx.fillStyle = "rgba(212,178,127,0.55)"; ctx.fillRect(lx + 34, ly - 8, 30, 9);
        }
      });
    };

    const loop = (now: number) => {
      if (visible) draw((now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      stage.style.setProperty("--mx", mouse.tx.toFixed(3));
      stage.style.setProperty("--my", mouse.ty.toFixed(3));
    };

    resize();
    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(8); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    if (reduced) draw(8);
    else {
      t0 = performance.now() - 8000;
      raf = requestAnimationFrame(loop);
      window.addEventListener("pointermove", onMove, { passive: true });
    }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", onMove); };
  }, []);

  const c = cards;
  return (
    <div ref={stageRef} className="hero-stage pointer-events-none absolute inset-0" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#060e1a_0%,rgba(6,14,26,0.92)_30%,rgba(6,14,26,0.25)_60%,rgba(6,14,26,0)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(6,14,26,0.9)_0%,rgba(6,14,26,0.78)_55%,rgba(6,14,26,0.2)_100%)]" />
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
