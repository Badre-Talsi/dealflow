"use client";
import { useState } from "react";
import type { HomeCopy } from "@/i18n/home";
import { Covered } from "./Covered";
import { Seal } from "./Seal";

const WIDTH = [22, 18, 9, 8, 13];

/** The same file as four people see it. The seal is only open for the owner. */
export function WhoSees({ t, hidden, seal }: { t: Omit<HomeCopy["who"], "range">; hidden: string; seal: [open: string, closed: string] }) {
  const [on, setOn] = useState(3);
  const r = t.roles[on];
  return (
    <div className="pair pair-top">
      <div>
        <h2 className="h-section">{t.h}</h2><p className="lead mt-5">{t.p}</p>
        <div className="segments mt-8" role="group" aria-label={t.label}>
          {t.roles.map((x, i) => <button key={x.name} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{x.name}</button>)}
        </div>
      </div>
      <article className="file" aria-live="polite">
        <Seal broken={on === 0} label={seal[on === 0 ? 0 : 1]} className="file-seal" />
        <h3>{r.title}</h3><p>{r.body}</p>
        <dl>{t.fields.map((f, i) => <div key={f}><dt>{f}</dt><dd>{r.rows[i] ?? <Covered label={hidden} width={WIDTH[i]} />}</dd></div>)}</dl>
        <p className="small">{t.note}</p>
      </article>
    </div>
  );
}
