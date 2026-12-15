"use client";
import { useActionState } from "react";
import type { DeleteState } from "@/app/[lang]/app/(workspace)/documents/actions";

export function DeleteDocument({ id, label, confirm, action }: { id: string; label: string; confirm: string; action: (p: DeleteState, fd: FormData) => Promise<DeleteState> }) {
  const [s, act, pending] = useActionState(action, null);
  return (
    <form action={act} onSubmit={(e) => { if (!window.confirm(confirm)) e.preventDefault(); }} className="inline">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="text-[12.5px] text-muted hover:text-danger disabled:opacity-50">{pending ? "…" : label}</button>
      {s?.error && <span className="ml-1 text-[12px] text-danger">!</span>}
    </form>
  );
}
