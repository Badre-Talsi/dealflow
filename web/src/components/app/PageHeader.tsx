import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, sub, action, back }: { title: string; sub?: string; action?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-7">
      {back && <Link href={back.href} className="mb-3 inline-block text-[13px] text-muted hover:text-ink-900">← {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[34px] leading-tight">{title}</h1>
          {sub && <p className="mt-1 text-[14px] text-muted">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export const primaryLink = "inline-flex items-center gap-2 rounded-md bg-ink-900 px-3.5 py-2 text-[13.5px] font-medium text-paper transition hover:bg-ink-700";
export const th = "px-4 py-2.5 text-left text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted";
export const td = "px-4 py-3 text-[13.5px]";

/** Small extruded "PDF" chip used in document lists. */
export function PdfIcon({ className = "" }: { className?: string }) {
  return <span className={`pdf-chip ${className}`} aria-hidden="true"><span>PDF</span></span>;
}
