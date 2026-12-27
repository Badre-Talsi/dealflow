"use client";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import activo from "@/assets/app-activo.webp";
import cruce from "@/assets/app-cruce.webp";
import operaciones from "@/assets/app-operaciones.webp";
import panel from "@/assets/app-panel.webp";
import type { SiteCopy } from "@/i18n/site";

// Imported, not linked by name: the address changes with the picture, so nobody keeps seeing an old screenshot.
const SHOTS: Record<string, typeof panel> = { panel, cruce, operaciones, activo };

/** Real screens of the application, with demo data. One tab per screen. */
export function ProductDeck({ t }: { t: SiteCopy["product"] }) {
  const [on, setOn] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = t.screens.length;
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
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
            <span className="block text-[17px] font-semibold">{s.name}</span><span className="deck-tab-body">{s.body}</span>
          </button>
        ))}
      </div>
      {t.screens.map((s, i) => (
        <div key={s.id} role="tabpanel" id={`panel-${s.id}`} aria-labelledby={`tab-${s.id}`} hidden={i !== on} className="deck">
          <Image src={SHOTS[s.id]} alt={s.alt} sizes="(max-width: 1240px) 100vw, 1200px" />
        </div>
      ))}
    </div>
  );
}
