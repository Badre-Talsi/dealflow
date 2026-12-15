import Link from "next/link";
import type { CSSProperties } from "react";
import { explain } from "@/lib/match-explain";
import type { MatchReason } from "@/lib/matching";
import { Badge } from "@/components/ui/primitives";

/** Circular fit gauge (CSS only). */
export function ScoreRing({ score, size = 46 }: { score: number; size?: number }) {
  const tone = score >= 80 ? "#2f8f6b" : score >= 60 ? "#b8925a" : "#94a3b8";
  return (
    <span className="score-ring" style={{ "--s": score, "--c": tone, width: size, height: size } as CSSProperties} aria-label={`${score}/100`}>
      <span>{score}</span>
    </span>
  );
}

export function Reasons({ reasons, lang, cats, strat }: { reasons: MatchReason[]; lang: string; cats: Record<string, string>; strat?: Record<string, string> }) {
  return (
    <ul className="mt-1.5 grid gap-1">
      {reasons.map((r, i) => (
        <li key={r.key + i} className="flex gap-2 text-[12.5px] leading-5 text-ink-800">
          <span className={`mt-[3px] grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white ${r.ok ? "bg-verified" : "bg-warning"}`} aria-hidden="true">{r.ok ? "✓" : "!"}</span>
          {explain(r, lang, cats, strat)}
        </li>
      ))}
    </ul>
  );
}

/** One investor ↔ asset pair with its score and plain-language reasons. */
export function MatchRow({ score, title, href, sub, badges, reasons, lang, cats, strat }: {
  score: number; title: string; href: string; sub?: string | null; badges?: React.ReactNode;
  reasons: MatchReason[]; lang: string; cats: Record<string, string>; strat?: Record<string, string>;
}) {
  return (
    <li className="flex gap-4 py-4" data-testid="match-row">
      <ScoreRing score={score} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={href} className="text-[14.5px] font-medium hover:underline">{title}</Link>
          {sub && <span className="text-[13px] text-muted">· {sub}</span>}
          {badges}
        </div>
        <Reasons reasons={reasons} lang={lang} cats={cats} strat={strat} />
      </div>
    </li>
  );
}

export { Badge };
