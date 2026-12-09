import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  const v = {
    primary: "bg-ink-900 text-paper hover:bg-ink-700",
    secondary: "border border-line bg-white text-ink-900 hover:border-ink-600",
    ghost: "text-muted hover:text-ink-900 hover:bg-mist",
    danger: "text-danger hover:bg-danger/10",
  }[variant];
  return <button {...p} className={cx("inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-[13.5px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50", v, className)} />;
}

const field = "w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] text-ink-900 outline-none transition placeholder:text-muted/70 focus:border-ink-600 focus:ring-2 focus:ring-ink-600/15";

export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(field, className)} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(field, className)} />;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[12.5px] font-medium text-ink-800">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const t = { error: "border-danger/25 bg-danger/5 text-danger", success: "border-verified/25 bg-verified/5 text-verified", info: "border-line bg-mist text-ink-800" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-md border px-3 py-2.5 text-[13px] leading-5", t)}>{children}</div>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-xl border border-line bg-white", className)}>{children}</div>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "brass" | "verified" | "warning" }) {
  const t = { neutral: "bg-mist text-ink-800", brass: "bg-brass-soft text-ink-900", verified: "bg-verified/10 text-verified", warning: "bg-warning/10 text-warning" }[tone];
  return <span className={cx("inline-flex items-center rounded px-1.5 py-0.5 text-[11.5px] font-medium", t)}>{children}</span>;
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx("animate-pulse rounded-md bg-mist", className)} />;
