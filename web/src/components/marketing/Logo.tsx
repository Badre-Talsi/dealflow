/** Lacrion mark: a notarial seal around an "L", crossed by the redaction bar. One colour. */
export function LogoMark({ className = "h-7 w-7", inverted = false }: { className?: string; inverted?: boolean }) {
  const fg = inverted ? "#ffffff" : "#0b1a33";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke={fg} strokeWidth="1.3" />
      <circle cx="16" cy="16" r="12" fill="none" stroke={fg} strokeWidth="0.6" opacity="0.5" />
      <path d="M12 8.5V23.5H20.5" fill="none" stroke={fg} strokeWidth="2.1" strokeLinecap="square" />
      <rect x="7.5" y="14.6" width="17" height="2.8" fill={fg} />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark inverted={inverted} className="h-8 w-8" />
      <span className={`text-[23px] font-semibold leading-none ${inverted ? "text-paper" : "text-ink-900"}`}>
        Lacrion
      </span>
    </span>
  );
}
