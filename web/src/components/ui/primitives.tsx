import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const btn = "inline-flex min-h-8 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
const btnTone = {
  primary: "bg-ink-800 text-white hover:bg-ink-700",
  secondary: "border border-field bg-white text-ink-900 hover:border-ink-600",
  ghost: "text-muted hover:bg-mist hover:text-ink-900",
  danger: "text-danger hover:bg-danger/10",
};
/** Same look for links that act as buttons. */
export const buttonClass = (variant: keyof typeof btnTone = "primary", className?: string) => cx(btn, btnTone[variant], className);

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btnTone }) {
  return <button {...p} className={buttonClass(variant, className)} />;
}

const field = "w-full rounded-md border border-field bg-white px-2.5 text-[13px] text-ink-900 transition placeholder:text-muted hover:border-ink-600 focus:border-ink-600 disabled:bg-mist";

export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(field, "h-8", className)} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(field, "h-8", className)} />;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(field, "py-1.5", className)} />;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1">
      <span className="text-[12px] font-medium text-ink-800">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

/** Checkbox shown as a selectable option; the native input stays reachable by keyboard. */
export function CheckOption({ name, value, label, defaultChecked }: { name: string; value: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="relative cursor-pointer">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="inline-block rounded-md border border-field bg-white px-2 py-0.5 text-[12px] transition hover:border-ink-600 peer-checked:border-ink-800 peer-checked:bg-ink-800 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-600">{label}</span>
    </label>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const t = { error: "border-danger/40 bg-white text-danger", success: "border-verified/40 bg-white text-verified", info: "border-line bg-white text-muted" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-md border px-3 py-2 text-[13px]", t)}>{children}</div>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-md border border-line bg-white", className)}>{children}</div>;
}

/** Card with a title bar. Content decides its own padding, so tables can run edge to edge. */
export function Panel({ title, action, className, children }: { title: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cx("min-w-0 rounded-md border border-line bg-white", className)}>
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-3 py-2">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

/** Row of key figures sharing one frame. */
export function Figures({ items, className = "sm:grid-cols-4" }: { items: { label: string; value: ReactNode; href?: string }[]; className?: string }) {
  return (
    <dl className={cx("grid grid-cols-2 gap-px overflow-hidden max-sm:[&>div:last-child:nth-child(odd)]:col-span-2 rounded-md border border-line bg-line", className)}>
      {items.map((x) => (
        <div key={x.label} className="relative bg-white px-3 py-2 transition has-[a:hover]:bg-mist">
          <dt className="text-[12px] text-muted">{x.href ? <Link href={x.href} className="after:absolute after:inset-0">{x.label}</Link> : x.label}</dt>
          <dd className="flex items-center gap-2 text-[18px] font-semibold leading-6 tabular-nums">{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const dot = { brass: "bg-brass", verified: "bg-verified", warning: "bg-brass", danger: "bg-danger" };
/** Status in plain text; a dot is added only when the status means something to act on or to trust. */
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | keyof typeof dot }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[12px]", tone === "neutral" ? "text-muted" : "text-ink-900")}>
      {tone !== "neutral" && <span className={cx("h-1.5 w-1.5 shrink-0 rounded-full", dot[tone])} aria-hidden="true" />}
      {children}
    </span>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx("rounded-md border border-line bg-mist", className)} />;
