"use client";
import { useActionState } from "react";
import type { DemoState } from "@/app/[lang]/app/(workspace)/demo-actions";
import type { ModuleDictionary } from "@/i18n/modules";
import { Button, Card } from "@/components/ui/primitives";

type Act = (prev: DemoState, fd: FormData) => Promise<DemoState>;

/** Admin-only card to load or remove the fictional demo dataset. */
export function DemoDataCard({ t, load, clear }: { t: ModuleDictionary["dashboard"]["demo"]; load: Act; clear: Act }) {
  const [ls, loadAction, loading] = useActionState(load, null);
  const [cs, clearAction, clearing] = useActionState(clear, null);
  const s = cs ?? ls;
  const msg = s?.ok ? t[s.ok] : s?.error ? t[s.error] : null;
  return (
    <Card className="px-3 py-2.5">
      <p><b className="font-semibold">{t.title}.</b> <span className="text-muted">{t.body}</span></p>
      {msg && <p role="status" className={`mt-1 ${s?.error ? "text-danger" : "text-verified"}`}>{msg}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <form action={loadAction}>
          <Button variant="secondary" disabled={loading || clearing}>{loading ? "…" : t.load}</Button>
        </form>
        <form action={clearAction} onSubmit={(e) => { if (!window.confirm(t.confirm)) e.preventDefault(); }}>
          <Button variant="danger" disabled={loading || clearing}>{clearing ? "…" : t.clear}</Button>
        </form>
      </div>
    </Card>
  );
}
