"use client";
import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";
import type { SheetState } from "@/app/[lang]/app/(share)/assets/[id]/share/actions";
import type { Finding } from "@/lib/blind-check";
import { Alert, Button, Field, Input, Panel, Select, Textarea, buttonClass } from "@/components/ui/primitives";

type Texts = {
  edit: string; summary: string; highlights: string; highlightsHint: string; contact: string; contactHint: string; language: string; es: string; en: string;
  save: string; saved: string; unsaved: string; download: string; approve: string; approveTitle: string; confirm: string; onlyAdmin: string; justApproved: string;
  check: string; clean: string; partial: string; warnTitle: string; checkNote: string; leak: Record<string, string>; errors: Record<string, string>;
};
type Act = (p: SheetState, fd: FormData) => Promise<SheetState>;
type Props = {
  t: Texts; save: Act; approve: Act | null; pdf: string | null; canApprove: boolean; exists: boolean; approved: boolean; findings: Finding[]; full: boolean;
  initial: { lang: string; summary: string; highlights: string; contact: string };
};

function Findings({ items, t }: { items: Finding[]; t: Texts }) {
  return <ul className="mt-1.5 grid gap-1">{items.map((f) => <li key={f.key + f.found}><strong className="font-semibold">«{f.found}»</strong> <span className="text-muted">{t.leak[f.key]}</span></li>)}</ul>;
}

export function BlindSheetForm({ t, save, approve, pdf, canApprove, exists, approved, findings, full, initial }: Props) {
  const [saved, onSave, saving] = useActionState(save, null);
  const [appr, onApprove, approving] = useActionState(approve ?? save, null);
  const [dirty, setDirty] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [last, setLast] = useState<SheetState>(null);
  const [old, setOld] = useState<SheetState>(null); // an approval error about a text that has since been replaced
  if (saved !== last) { setLast(saved); if (saved?.ok) { setDirty(false); setOld(appr); } }
  // Sent by hand so that React does not empty the fields when the server returns an error.
  const send = (go: (fd: FormData) => void) => (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => go(fd)); };
  const warn = findings.filter((f) => f.level === "warn");
  const error = (s: SheetState, leak: string) => s?.error && <Alert>{s.error === "leak" ? leak : t.errors[s.error]}{s.findings && <Findings items={s.findings.filter((f) => f.level === "block")} t={t} />}</Alert>;

  return (
    <div className="grid content-start gap-4">
      <Panel title={t.edit}>
        <form ref={form} onSubmit={send(onSave)} onChange={() => setDirty(true)} className="grid gap-3 p-3" data-testid="sheet-form">
          {error(saved, t.errors.leak)}
          <Field label={t.summary}><Textarea name="summary" rows={6} maxLength={900} required defaultValue={initial.summary} /></Field>
          <Field label={t.highlights} hint={t.highlightsHint}><Textarea name="highlights" rows={4} maxLength={900} defaultValue={initial.highlights} /></Field>
          <Field label={t.contact} hint={t.contactHint}><Input name="contact" maxLength={160} defaultValue={initial.contact} /></Field>
          <Field label={t.language}><Select name="lang" defaultValue={initial.lang}><option value="es">{t.es}</option><option value="en">{t.en}</option></Select></Field>
          <div className="flex items-center gap-3">
            <Button type="submit" variant={exists && !dirty ? "secondary" : "primary"} disabled={saving}>{saving ? "…" : t.save}</Button>
            {saved?.ok && !dirty && !approved && <span role="status" className="text-verified">{t.saved}</span>}
          </div>
        </form>
      </Panel>

      {exists && (
        <Panel title={t.check}>
          <div className="p-3" data-testid="sheet-check">
            {warn.length === 0 ? <p>{t.clean}</p> : <><p className="font-semibold text-wax">{t.warnTitle}</p><Findings items={warn} t={t} /></>}
            {!full && <p className="mt-2 text-muted">{t.partial}</p>}
            <p className="mt-2 text-[12px] text-muted">{t.checkNote}</p>
          </div>
        </Panel>
      )}

      {exists && (
        <Panel title={t.approveTitle}>
          <div className="grid gap-3 p-3">
            {appr !== old && error(appr, t.errors.leakApprove)}
            {approved ? (
              <>
                {appr?.ok === "approved" && <p role="status" className="text-verified">{t.justApproved}</p>}
                {dirty ? <p className="text-muted">{t.unsaved}</p> : pdf && <a href={pdf} className={buttonClass("primary", "w-fit")}>{t.download}</a>}
              </>
            ) : !canApprove ? <p className="text-muted">{t.onlyAdmin}</p> : dirty ? <p className="text-muted">{t.unsaved}</p> : (
              <form onSubmit={send(onApprove)} className="grid gap-3">
                <label className="flex cursor-pointer items-start gap-2.5"><input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 shrink-0 accent-ink-800" /><span>{t.confirm}</span></label>
                <Button type="submit" className="w-fit" disabled={approving}>{approving ? "…" : t.approve}</Button>
              </form>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
