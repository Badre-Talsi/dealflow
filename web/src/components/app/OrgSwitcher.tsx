"use client";

/** Organisation selector that switches as soon as a new one is chosen (no extra button). */
export function OrgSwitcher({ action, current, orgs, label }: { action: (fd: FormData) => void | Promise<void>; current: string; orgs: { id: string; name: string }[]; label: string }) {
  return (
    <form action={action} className="relative flex items-center">
      <select name="org_id" defaultValue={current} aria-label={label}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-8 max-w-[60vw] appearance-none truncate rounded-md border border-field bg-white pl-2.5 pr-8 text-[13px] font-medium transition hover:border-ink-600">
        {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <svg viewBox="0 0 12 12" className="pointer-events-none absolute right-2.5 h-3 w-3 text-muted" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      <noscript><button className="ml-2 text-[12px] underline">OK</button></noscript>
    </form>
  );
}
