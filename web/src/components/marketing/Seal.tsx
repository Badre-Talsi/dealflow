import { useId } from "react";

const R = [93, 97, 90, 95, 99, 92, 88, 96, 94, 89, 98, 93, 90, 97, 91, 95];
const pts = R.map((d, i) => { const t = (i / R.length) * 2 * Math.PI; return [100 + d * Math.cos(t), 100 + d * Math.sin(t)]; });
const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
const EDGE = `M${mid(pts[pts.length - 1], pts[0])}${pts.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${mid(q, pts[(i + 1) % pts.length])}`).join("")}Z`;
const CRACK = "118 -20 96 34 112 66 88 104 106 138 84 220";

/** Wax seal with the Lacrion mark. It is drawn in two halves so that it can break. Decorative unless `label` is given. */
export function Seal({ broken = false, pending = false, label, className = "" }: { broken?: boolean; pending?: boolean; label?: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const face = (
    <>
      <path d={EDGE} fill={`url(#g${id})`} /><circle cx="100" cy="100" r="69" fill="#8f0e18" />
      <path d="M31 100a69 69 0 0 1 138 0" fill="none" stroke="#5f060d" strokeWidth="5" /><path d="M31 100a69 69 0 0 0 138 0" fill="none" stroke="#e0525a" strokeWidth="4" />
      <path d="M86 62v73h42M66 97h68" transform="translate(-2 -2)" fill="none" stroke="#5f060d" strokeWidth="12" /><path d="M86 62v73h42M66 97h68" fill="none" stroke="#d13c46" strokeWidth="10" />
    </>
  );
  return (
    <svg viewBox="0 0 200 200" className={`seal ${className}`} data-broken={broken} data-pending={pending} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#cf2c37" /><stop offset="1" stopColor="#860b15" /></linearGradient>
        <clipPath id={`a${id}`}><polygon points={`-20 -20 ${CRACK} -20 220`} /></clipPath><clipPath id={`b${id}`}><polygon points={`220 -20 ${CRACK} 220 220`} /></clipPath>
      </defs>
      {!broken && <g className="whole">{face}</g>}
      <g><g clipPath={`url(#a${id})`}>{face}</g></g><g><g clipPath={`url(#b${id})`}>{face}</g></g>
    </svg>
  );
}
