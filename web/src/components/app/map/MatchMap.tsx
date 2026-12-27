"use client";
import { Component, useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MatchReason } from "@/lib/matching";
import { layoutMap, visibleNames } from "@/lib/match-map";
import { buttonClass, Select } from "@/components/ui/primitives";
import { Reasons } from "@/components/app/MatchRow";

/** three.js and React Three Fiber live behind this import: nothing is downloaded until the map is on screen. */
const MapScene = dynamic(() => import("./MapScene"), { ssr: false });

export type MapNode = { id: string; name: string; company: string | null; score: number; near: boolean; status: string; source: string; reasons: MatchReason[] };
export type MapDeal = { id: string; title: string; detail: string };
type Texts = {
  asset: string; fits: string; near: string; hint: string; none: string; noWebgl: string; toList: string; why: string; whyNear: string; of100: string;
  deal: string; deals: string; noDeal: string; openDeal: string; createDeal: string; openInvestor: string; group: string; loading: string;
};
type Props = {
  lang: string; t: Texts; hidden: string; assets: { id: string; name: string }[]; asset: { id: string; name: string; detail: string };
  nodes: MapNode[]; total: number; deals: MapDeal[]; canWrite: boolean; cats: Record<string, string>; strat: Record<string, string>;
};

class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

let webgl: boolean | null = null;
function hasWebgl() {
  if (webgl === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { webgl = false; }
  }
  return webgl;
}
const never = () => () => {};
const motion = (cb: () => void) => { const m = matchMedia("(prefers-reduced-motion: reduce)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

export function MatchMap({ lang, t, hidden, assets, asset, nodes, total, deals, canWrite, cats, strat }: Props) {
  const router = useRouter();
  const [pending, go] = useTransition();
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const frame = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
  const supported = useSyncExternalStore(never, hasWebgl, () => true);
  const still = useSyncExternalStore(motion, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const onReady = useCallback(() => setReady(true), []), onFail = useCallback(() => setFailed(true), []);
  const broken = failed || !supported;

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [broken]);

  const map = useMemo(() => (box ? layoutMap(nodes, box.w, box.h) : null), [nodes, box]);
  const names = useMemo(() => (map && box ? visibleNames(map.nodes, map.size, box.w) : new Set<string>()), [map, box]);
  const shown = map?.nodes ?? [];
  const sel = shown.find((n) => n.id === picked) ?? shown[0];
  const left = total - shown.length;
  const list = `/${lang}/app/matching`;

  function pick(id: string) {
    setPicked(id);
    // On a phone the explanation is under the map: bring it into view.
    if (matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }));
  }

  return (
    <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_322px]" aria-busy={pending} data-testid="match-map">
      <div className="min-w-0 rounded-md border border-line bg-white">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-2">
          <label htmlFor="map-asset" className="text-[12px] text-muted">{t.asset}</label>
          <Select id="map-asset" value={asset.id} className="w-auto min-w-0 max-w-full sm:max-w-[320px]" disabled={pending}
            onChange={(e) => { const id = e.target.value; go(() => router.replace(`${list}?view=map&asset=${id}`, { scroll: false })); }}>
            {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
          <span className="text-[12px] text-muted">{asset.detail}</span>
        </div>

        {broken ? (
          <div className="px-4 py-12 text-center" role="status">
            <p className="mb-3">{t.noWebgl}</p>
            <Link href={list} className={buttonClass("secondary")}>{t.toList}</Link>
          </div>
        ) : (
          <div ref={frame} className={`relative h-[340px] overflow-hidden sm:h-[530px] ${pending ? "opacity-50" : ""}`}>
            {!ready && <p className="absolute inset-x-0 bottom-3 text-center text-[12px] text-muted" role="status">{t.loading}</p>}
            {map && box && (
              <>
                <div className="absolute inset-0"><Guard onFail={onFail}><MapScene nodes={map.nodes} size={map.size} scale={map.scale} still={still} onReady={onReady} onFail={onFail} /></Guard></div>
                <div className={`absolute left-1/2 top-1/2 ${ready ? "" : "invisible"}`}>
                  {map.labels.map((l) => <span key={l.ring} aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 bg-white px-1 text-[12px] leading-4 text-muted" style={{ left: l.x, top: l.y }}>{l.ring}</span>)}
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute -left-2.5 -top-2.5 h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2" /></svg>
                  <span className="absolute top-[30px] line-clamp-2 w-max max-w-[140px] -translate-x-1/2 bg-white/90 text-center text-[12px] font-semibold leading-4">{asset.name}</span>
                  <div role="group" aria-label={t.group}>
                    {shown.map((n) => {
                      const on = n.id === sel?.id, hit = Math.max(map.size, 26);
                      const named = names.has(n.id) || over === n.id || (on && box.w >= 640);
                      return (
                        <button key={n.id} type="button" data-testid="map-node" data-near={n.near} data-score={n.score} aria-pressed={on} aria-controls="map-panel"
                          aria-label={`${n.name}. ${n.score} ${t.of100}. ${n.near ? t.near : t.fits}`}
                          onClick={() => pick(n.id)} onMouseEnter={() => setOver(n.id)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(n.id)} onBlur={() => setOver(null)}
                          className={`absolute grid -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-[12px] font-semibold tabular-nums ${n.near ? "text-ink-900" : "text-white"} ${over === n.id ? "z-20" : on ? "z-10" : ""}`}
                          style={{ left: n.x, top: n.y, width: hit, height: hit }}>
                          {on && <span aria-hidden="true" className="absolute -inset-1.5 rounded-md border-2 border-ink-600" />}
                          {n.score}
                          {named && <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 max-w-[230px] -translate-x-1/2 truncate whitespace-nowrap bg-white/90 px-0.5 font-medium leading-4 text-ink-900 ${n.y < 0 ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}>{n.name}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-3 py-2 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3"><circle cx="6" cy="6" r="5.5" fill="#1e3a5f" /></svg>{t.fits}</span>
          <span className="inline-flex items-center gap-1.5"><svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3"><path d="M6 1 11 6 6 11 1 6Z" fill="none" stroke="#4f5d70" strokeWidth="1.5" /></svg>{t.near}</span>
          <span>{t.hint}</span>
          {!broken && box && left > 0 && <span data-testid="map-left">{hidden.replace("{shown}", String(shown.length)).replace("{left}", String(left))} <Link href={list} className="font-medium text-ink-900 underline">{t.toList}</Link></span>}
        </div>
      </div>

      <div ref={panel} id="map-panel" role="region" aria-label={t.why} aria-live="polite" className="min-w-0 scroll-mb-4 rounded-md border border-line bg-white" data-testid="map-panel">
        {!sel ? !broken && box ? <p className="p-3 text-muted">{t.none}</p> : null : (
          <>
            <div className="flex gap-3 border-b border-line p-3">
              <span className="text-[18px] font-semibold leading-6 tabular-nums">{sel.score}</span>
              <div className="min-w-0"><h2 className="break-words text-[13px] font-semibold">{sel.name}</h2>
                <p className="text-[12px] text-muted">{[sel.company, sel.near ? t.near : t.fits, sel.status].filter(Boolean).join(" · ")}<br />{sel.source}</p></div>
            </div>
            <div className="border-b border-line p-3"><h3 className="mb-1.5 text-[12px] font-medium text-muted">{sel.near ? t.whyNear : t.why}</h3><Reasons reasons={sel.reasons} lang={lang} cats={cats} strat={strat} className="" /></div>
          </>
        )}
        <div className="grid gap-3 p-3">
          <h3 className="text-[12px] font-medium text-muted">{deals.length > 1 ? t.deals : t.deal}</h3>
          {deals.map((d) => (
            <div key={d.id}>
              <p className="break-words font-medium">{d.title}</p><p className="text-[12px] text-muted">{d.detail}</p>
              <Link href={`/${lang}/app/pipeline?deal=${d.id}`} aria-label={`${t.openDeal}: ${d.title}`} className={buttonClass(deals.length === 1 ? "primary" : "secondary", "mt-2 w-full")}>{t.openDeal}</Link>
            </div>
          ))}
          {deals.length === 0 && <><p>{t.noDeal}</p>{canWrite && <Link href={`/${lang}/app/assets/${asset.id}#operacion`} className={buttonClass("primary", "w-full")}>{t.createDeal}</Link>}</>}
          {sel && <Link href={`/${lang}/app/investors/${sel.id}`} className={buttonClass("ghost", "w-full")}>{t.openInvestor}</Link>}
        </div>
      </div>
    </div>
  );
}
