"use client";
import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/lib/forms";
import { Alert, Button } from "@/components/ui/primitives";

type Props = {
  action: (p: ActionState, fd: FormData) => Promise<ActionState>;
  errors: Record<string, string>;
  submit: string;
  children: ReactNode;
  className?: string;
  resetOnOk?: boolean;
  cancelHref?: string;
  cancelLabel?: string;
};

/** Form bound to a server action: shows pending state and translated errors. */
export function ActionForm({ action, errors, submit, children, className = "grid gap-4", resetOnOk, cancelHref, cancelLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (resetOnOk && state?.ok) ref.current?.reset(); }, [state, resetOnOk]);
  // Submit manually so React does not clear the user's input when the server returns a validation error.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return (
    <form ref={ref} onSubmit={onSubmit} className={className}>
      {state?.error && <Alert>{errors[state.error] ?? errors.generic}</Alert>}
      {children}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "…" : submit}</Button>
        {cancelHref && <a href={cancelHref} className="text-[13px] text-muted hover:text-ink-900">{cancelLabel}</a>}
      </div>
    </form>
  );
}

/** Submit button that asks for confirmation before destructive actions. */
export function ConfirmButton({ label, confirm, className = "" }: { label: string; confirm: string; className?: string }) {
  return (
    <button
      type="submit"
      className={`text-[13px] text-danger hover:underline ${className}`}
      onClick={(e) => { if (!window.confirm(confirm)) e.preventDefault(); }}
    >
      {label}
    </button>
  );
}
