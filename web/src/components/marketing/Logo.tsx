/** Lacrion mark: a notarial seal around an "L", crossed by the brass redaction bar. */
export function LogoMark({ className = "h-7 w-7", inverted = false }: { className?: string; inverted?: boolean }) {
  const fg = inverted ? "#fafaf7" : "#0a1628";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke={fg} strokeWidth="1.3" />
      <circle cx="16" cy="16" r="12" fill="none" stroke={fg} strokeWidth="0.6" opacity="0.5" />
      <path d="M12 8.5V23.5H20.5" fill="none" stroke={fg} strokeWidth="2.1" strokeLinecap="square" />
      <rect x="7.5" y="14.6" width="17" height="2.8" fill="#b8925a" />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark inverted={inverted} className="h-8 w-8" />
      <span className={`font-display text-[25px] leading-none tracking-[-0.01em] ${inverted ? "text-paper" : "text-ink-900"}`}>
        Lacrion
      </span>
    </span>
  );
}
