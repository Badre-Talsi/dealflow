/** A value hidden under a dark bar. `width` in characters. */
export function Covered({ label, width }: { label: string; width: number }) {
  return <span className="covered" style={{ width: `${width}ch` }} role="img" aria-label={label} />;
}
