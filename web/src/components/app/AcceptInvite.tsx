"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/[lang]/app/actions";
import { Alert, Button } from "@/components/ui/primitives";

export function AcceptInvite({ label, invalid, action }: { label: string; invalid: string; action: (p: FormState) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="grid gap-3">
      {state?.error && <Alert>{invalid}</Alert>}
      <Button type="submit" disabled={pending} className="py-2.5">{pending ? "…" : label}</Button>
    </form>
  );
}
