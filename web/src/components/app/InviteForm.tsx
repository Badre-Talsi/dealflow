"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/[lang]/app/actions";
import type { AppDictionary } from "@/i18n/app";
import { Alert, Button, Field, Input, Select } from "@/components/ui/primitives";

export function InviteForm({ t, generic, action }: { t: AppDictionary["team"]; generic: string; action: (p: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="grid gap-3">
      {state?.error && <Alert>{t.errors[state.error as keyof typeof t.errors] ?? generic}</Alert>}
      {state?.ok && !state.link && <Alert tone="success">{t.sent}</Alert>}
      {state?.link && (
        <Alert tone="info">
          {t.copyLink}
          <input readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="mt-1.5 h-8 w-full rounded-md border border-field bg-white px-2 text-[12px] text-ink-900" />
        </Alert>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
        <Field label={t.email}><Input name="email" type="email" required maxLength={320} /></Field>
        <Field label={t.role}>
          <Select name="role" defaultValue="member">
            {(["admin", "member", "viewer"] as const).map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
          </Select>
        </Field>
        <Button type="submit" disabled={pending}>{pending ? "…" : t.send}</Button>
      </div>
      <p className="text-[12px] leading-5 text-muted">{t.roleHelp}</p>
    </form>
  );
}
