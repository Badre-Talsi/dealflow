"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/primitives";
import type { DeleteState } from "@/app/[lang]/app/(workspace)/documents/actions";

export function DeleteDocument({ id, label, confirm, action }: { id: string; label: string; confirm: string; action: (p: DeleteState, fd: FormData) => Promise<DeleteState> }) {
  const [s, act, pending] = useActionState(action, null);
  return (
    <form action={act} onSubmit={(e) => { if (!window.confirm(confirm)) e.preventDefault(); }} className="inline">
      <input type="hidden" name="id" value={id} />
      <Button variant="danger" disabled={pending}>{pending ? "…" : label}</Button>
      {s?.error && <span className="ml-1 text-[12px] text-danger">!</span>}
    </form>
  );
}
