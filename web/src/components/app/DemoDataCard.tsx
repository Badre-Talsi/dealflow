"use client";
import { useActionState } from "react";
import type { DemoState } from "@/app/[lang]/app/(workspace)/demo-actions";
import type { ModuleDictionary } from "@/i18n/modules";

type Act = (prev: DemoState, fd: FormData) => Promise<DemoState>;

/** Admin-only card to load or remove the fictional demo dataset. */
export function DemoDataCard({ t, load, clear }: { t: ModuleDictionary["dashboard"]["demo"]; load: Act; clear: Act }) {
  const [ls, loadAction, loading] = useActionState(load, null);
  const [cs, clearAction, clearing] = useActionState(clear, null);
  const s = cs ?? ls;
  const msg = s?.ok ? t[s.ok] : s?.error ? t[s.error] : null;
  return (
    <div className="mt-5 flex flex-col gap-4 rounded-xl border border-dashed border-brass/60 bg-brass-soft/40 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-[560px]">
        <h2 className="text-[15px] font-medium">{t.title}</h2>
        <p className="mt-1 text-[13.5px] leading-6 text-muted">{t.body}</p>
        {msg && <p role="status" className={`mt-2 text-[13px] ${s?.error ? "text-danger" : "text-verified"}`}>{msg}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <form action={loadAction}>
          <button disabled={loading || clearing} className="rounded-md bg-ink-900 px-3.5 py-2 text-[13px] font-medium text-paper transition hover:bg-ink-700 disabled:opacity-60">{loading ? "…" : t.load}</button>
        </form>
        <form action={clearAction} onSubmit={(e) => { if (!window.confirm(t.confirm)) e.preventDefault(); }}>
          <button disabled={loading || clearing} className="rounded-md border border-line bg-white px-3.5 py-2 text-[13px] text-ink-800 transition hover:border-ink-600 disabled:opacity-60">{clearing ? "…" : t.clear}</button>
        </form>
      </div>
    </div>
  );
}
