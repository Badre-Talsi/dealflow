"use client";

/** Organisation selector that switches as soon as a new one is chosen (no extra button). */
export function OrgSwitcher({ action, current, orgs, label }: { action: (fd: FormData) => void | Promise<void>; current: string; orgs: { id: string; name: string }[]; label: string }) {
  return (
    <form action={action} className="relative flex items-center">
      <span className="pointer-events-none absolute left-2.5 grid h-5 w-5 place-items-center rounded bg-ink-900 font-display text-[12px] text-brass" aria-hidden="true">
        {orgs.find((o) => o.id === current)?.name.charAt(0).toUpperCase()}
      </span>
      <select name="org_id" defaultValue={current} aria-label={label}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="appearance-none rounded-lg border border-line bg-white py-1.5 pl-9 pr-8 text-[13.5px] font-medium shadow-[0_1px_0_#e3e5e9] outline-none transition hover:border-ink-600 focus:border-ink-600">
        {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <svg viewBox="0 0 12 12" className="pointer-events-none absolute right-2.5 h-3 w-3 text-muted" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      <noscript><button className="ml-2 text-[12px] underline">OK</button></noscript>
    </form>
  );
}
