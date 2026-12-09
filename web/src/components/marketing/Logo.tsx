/** Dealflow mark: a sealed ledger — three lines, the middle one redacted in brass. */
export function LogoMark({ className = "h-7 w-7", inverted = false }: { className?: string; inverted?: boolean }) {
  const bg = inverted ? "#fafaf7" : "#0a1628";
  const fg = inverted ? "#0a1628" : "#fafaf7";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill={bg} />
      <rect x="8" y="9" width="16" height="2.2" rx="1.1" fill={fg} />
      <rect x="8" y="14.9" width="11" height="2.2" rx="1.1" fill="#b8925a" />
      <rect x="8" y="20.8" width="13" height="2.2" rx="1.1" fill={fg} opacity="0.55" />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark inverted={inverted} />
      <span className={`text-[17px] font-semibold tracking-[-0.02em] ${inverted ? "text-paper" : "text-ink-900"}`}>
        Dealflow
      </span>
    </span>
  );
}
