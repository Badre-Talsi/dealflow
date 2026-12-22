"use client";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ScrollTilt } from "./ScrollTilt";
import type { SiteCopy } from "@/i18n/site";

/** Real screens of the application (demo data) stacked in depth; choosing one brings it forward. */
export function ProductDeck({ t }: { t: SiteCopy["product"] }) {
  const [on, setOn] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = t.screens.length;
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (on + d + n) % n;
    setOn(next); tabs.current[next]?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label={t.title} onKeyDown={key} className="deck-tabs">
        {t.screens.map((s, i) => (
          <button key={s.id} ref={(el) => { tabs.current[i] = el; }} role="tab" id={`tab-${s.id}`} aria-controls={`panel-${s.id}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}>
            <span className="deck-tab-name">{s.name}</span>
            <span className="deck-tab-body">{s.body}</span>
          </button>
        ))}
      </div>
      <ScrollTilt>
        <div className="deck">
          {t.screens.map((s, i) => {
            const d = (i - on + n) % n;
            return (
              <div key={s.id} role="tabpanel" id={`panel-${s.id}`} aria-labelledby={`tab-${s.id}`} aria-hidden={d !== 0} className="deck-card" style={{ ["--d" as string]: d, zIndex: n - d }}>
                <Image src={`/media/app-${s.id}.webp`} alt={d === 0 ? s.alt : ""} width={2560} height={1500} sizes="(max-width: 1240px) 100vw, 1200px" />
              </div>
            );
          })}
        </div>
      </ScrollTilt>
    </div>
  );
}
