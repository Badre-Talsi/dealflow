import Link from "next/link";
import { explain } from "@/lib/match-explain";
import type { MatchReason } from "@/lib/matching";

/** Plain-language reasons in two aligned columns. Those that do not fit carry a gold "!". */
export function Reasons({ reasons, lang, cats, strat, className = "lg:grid-cols-2" }: { reasons: MatchReason[]; lang: string; cats: Record<string, string>; strat?: Record<string, string>; className?: string }) {
  return (
    <ul className={`grid gap-x-6 gap-y-0.5 ${className}`}>
      {reasons.map((r, i) => (
        <li key={r.key + i} className="flex gap-1.5 text-[12px] leading-[18px] text-muted">
          <svg viewBox="0 0 12 12" className={`mt-[3px] h-3 w-3 shrink-0 ${r.ok ? "text-verified" : "text-brass"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={r.ok ? "m2.5 6.4 2.3 2.3 4.7-5" : "M6 1.8v5M6 10v.1"} />
          </svg>
          <span>{explain(r, lang, cats, strat)}</span>
        </li>
      ))}
    </ul>
  );
}

/** One investor ↔ asset pair with its score and plain-language reasons. */
export function MatchRow({ score, title, href, sub, badges, reasons, lang, cats, strat, narrow }: {
  score: number; title: string; href: string; sub?: string | null; badges?: React.ReactNode;
  reasons: MatchReason[]; lang: string; cats: Record<string, string>; strat?: Record<string, string>; narrow?: boolean;
}) {
  return (
    <li className="flex gap-3 px-3 py-2" data-testid="match-row">
      <span className="w-9 shrink-0 text-right text-[18px] font-semibold leading-5 tabular-nums" aria-label={`${score}/100`}>{score}</span>
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex flex-wrap items-baseline gap-x-3">
          <Link href={href} className="text-[13px] font-medium hover:underline">{title}</Link>
          {sub && <span className="text-[12px] text-muted">{sub}</span>}
          {badges}
        </div>
        <Reasons reasons={reasons} lang={lang} cats={cats} strat={strat} className={narrow ? "" : undefined} />
      </div>
    </li>
  );
}
