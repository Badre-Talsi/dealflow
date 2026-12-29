"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AssetId } from "@/lib/sample-portfolio";
import { StillMap, type MapAsset } from "./StillMap";
import type { View, World } from "./world/engine";

const RELIEF = "/world/relief.webp", HEIGHTS = "/world/heights.png";
type Props = {
  t: { hint: string; route: string; stops: string[]; map: string; hiddenName: string; fictional: string };
  assets: MapAsset[]; region: [number, number, number]; scenes: ReactNode[];
};

const REST = { columns: 1, outside: 0, night: 0, dawn: 0 };
/** What the camera sees at each stop. On phones the picture goes up, because the text sits below. */
function stops(w: World, phone: boolean): View[] {
  const side = phone ? { ox: 0, oy: -0.245 } : { ox: 0.17, oy: 0 };
  return [
    { x: 3, z: 1, d: 116, p: 47, y: -9, ...REST, night: 0.12, ...(phone ? { ox: 0, oy: -0.16 } : { ox: 0.15, oy: 0.03 }) },
    { ...w.place("H01"), d: 13.5, p: 25, y: -26, ...REST, dawn: 0.1, ...side },
    { ...w.place("O03"), d: phone ? 16 : 14, p: 21, y: 25, ...REST, night: 0.3, ...side },
    { ...w.place("L04"), d: 14.5, p: 30, y: -30, ...REST, night: 0.55, ...side },
    { x: w.zone.x - 1, z: w.zone.z + 2, d: 58, p: 44, y: 10, columns: 0, outside: 1, night: 1, dawn: 0, ...side },
    { x: 3, z: 2, d: 112, p: 36, y: 12, ...REST, dawn: 1, ...(phone ? { ox: 0, oy: -0.16 } : { ox: 0.15, oy: 0.04 }) },
  ];
}
/** The camera rests at each stop, and between two of them it rises, travels and comes down. */
function between(all: View[], f: number): View {
  const i = Math.min(all.length - 2, Math.floor(f)), a = all[i], b = all[i + 1];
  const u = Math.max(0, Math.min(1, (f - i - 0.2) / 0.6)), t = u * u * u * (u * (u * 6 - 15) + 10), arc = Math.sin(Math.PI * t);
  const v = { ...a };
  for (const k of Object.keys(a) as (keyof View)[]) v[k] = a[k] + (b[k] - a[k]) * t;
  const far = Math.hypot(b.x - a.x, b.z - a.z), close = Math.max(a.d, b.d) < 30;
  v.d = Math.exp(Math.log(a.d) * (1 - t) + Math.log(b.d) * t) * (1 + arc * Math.min(0.95, (far / 26) * (close ? 1 : 0.12)));
  v.p += arc * 9;
  return v;
}

/** Opening of the site: scrolling flies over a fictional portfolio, one idea per stop. */
export function Flight({ t, assets, region, scenes }: Props) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<Partial<Record<AssetId, HTMLSpanElement | null>>>({});
  const [at, setAt] = useState({ step: 0, scene: 0 });
  const [state, setState] = useState<"waiting" | "live" | "still">("waiting");
  const last = scenes.length - 1;

  useEffect(() => {
    const el = root.current!, calm = matchMedia("(prefers-reduced-motion: reduce)"), phone = () => window.innerWidth <= 860;
    let world: World | null = null, gone = false, scene = 0, step = 0;

    const move = (now = false) => {
      const f = Math.max(0, Math.min(last, (window.scrollY - el.offsetTop) / ((el.offsetHeight - window.innerHeight) / last)));
      const n = Math.round(f), s = Math.abs(f - n) < 0.36 ? n : -1;
      if (n !== step || s !== scene) { step = n; scene = s; setAt({ step, scene }); }
      if (!world) return;
      world.active(window.scrollY < el.offsetTop + el.offsetHeight && !document.hidden);
      const all = stops(world, phone());
      world.look(calm.matches ? all[n] : between(all, f), now || calm.matches);
      world.drift(calm.matches ? 0 : (n === 0 || n === last) && s >= 0 ? 2.4 : 0.8);
    };
    const label = (id: AssetId, x: number, y: number, on: boolean, text: "place" | "name" | "outside") => {
      const p = pins.current[id];
      if (!p) return;
      const w = window.innerWidth, edge = phone() ? 44 : scene >= 0 ? w * 0.44 : 0;
      const show = on && x > edge && x < w - (phone() ? 44 : 30) && y > 82 && y < window.innerHeight - 60;
      p.dataset.on = String(show); p.dataset.text = text;
      if (show) p.style.transform = `translate(${x.toFixed(1)}px, ${(y - 6).toFixed(1)}px) translate(-50%, -100%)`;
    };

    const start = async () => {
      try {
        const { createWorld } = await import("./world/engine");
        if (gone || !canvas.current) return;
        const made = await createWorld({
          canvas: canvas.current, relief: RELIEF, heights: HEIGHTS, low: phone() || (navigator.hardwareConcurrency || 8) < 4,
          assets, hidden: { id: "H05", region },
          onDraw: (spots, zone, view) => {
            const outside = view.outside > 0.5;
            for (const a of assets) {
              const [x, y, front, near] = spots[a.id];
              if (outside) label(a.id, zone[0], zone[1], a.id === "H05" && zone[2], "outside");
              else label(a.id, x, y, front && (view.d > 70 ? !phone() || a.value > 30 : near > 0.55), near > 0.55 ? "name" : "place");
            }
          },
        });
        if (gone) { made.dispose(); return; }
        world = made;
        move(true);
        // One entrance only: the camera arrives from afar when the visit starts at the top.
        if (window.scrollY < 40 && !calm.matches) { world.look({ d: 175, p: 64, y: -26 }, true); world.ease(0.045); move(); setTimeout(() => world?.ease(0.11), 2600); }
        setState("live");
      } catch (e) {
        console.warn("3D is not available, showing the still map:", e instanceof Error ? e.message : e);
        if (!gone) setState("still");
      }
    };
    // The text is on screen before the 3D code is even requested.
    const timer = setTimeout(start, 60);
    const on = () => move();
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on); document.addEventListener("visibilitychange", on);
    on();
    return () => {
      gone = true; clearTimeout(timer); world?.dispose();
      window.removeEventListener("scroll", on); window.removeEventListener("resize", on); document.removeEventListener("visibilitychange", on);
    };
  }, [assets, region, last]);

  const go = (i: number) => {
    const el = root.current!;
    window.scrollTo({ top: el.offsetTop + ((el.offsetHeight - window.innerHeight) / last) * i, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="flight" id="inicio" ref={root}>
      <div className="flight-sky">
        <div className="world" data-state={state}>
          {state === "still" ? <StillMap label={t.map} relief={RELIEF} assets={assets} region={region} outside={at.step === 4} /> : <canvas ref={canvas} aria-hidden="true" />}
        </div>
        <div className="flight-veil" data-deep={at.step > 0 && at.step < last} />
        <div aria-hidden="true">
          {assets.map((a) => (
            <span key={a.id} ref={(el) => { pins.current[a.id] = el; }} className="pin" data-on="false" data-text="place">
              <span data-for="place">{a.place} <i>{a.price}</i></span><span data-for="name">{a.name}</span><span data-for="outside">{t.hiddenName}</span>
            </span>
          ))}
        </div>
        {scenes.map((s, i) => <section key={i} className="scene" data-scene={i} data-on={at.scene === i}>{s}</section>)}
        <p className="flight-hint" data-on={at.step === 0 && at.scene === 0}>{t.hint}</p>
        <p className="flight-note">{t.fictional}</p>
        <div className="route" role="group" aria-label={t.route}>
          {t.stops.map((x, i) => <button key={x} type="button" aria-current={i === at.step ? "step" : undefined} onClick={() => go(i)}>{x}</button>)}
        </div>
      </div>
    </div>
  );
}
