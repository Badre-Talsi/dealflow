import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/primitives";

export function PageHeader({ title, sub, action, back }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-4">
      {back && <Link href={back.href} className="mb-1 inline-block text-[12px] text-muted hover:text-ink-900">← {back.label}</Link>}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="break-words">{title}</h1>
          {sub && <p className="text-[13px] text-muted">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export const primaryLink = buttonClass("primary");
export const secondaryLink = buttonClass("secondary");
export const quietLink = "text-[12px] text-muted hover:text-ink-900 hover:underline";
/* Tables: one line per row, 36 px; the first and last columns align with the panel title. */
export const th = "h-8 whitespace-nowrap border-b border-rule px-3 text-left text-[12px] font-medium text-muted";
export const td = "h-9 px-3 py-1.5 text-[13px]";
export const tr = "border-b border-line last:border-0";
