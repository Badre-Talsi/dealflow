"use client";
import Link from "next/link";
import { useActionState, useEffect, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import type { AuthState } from "@/app/[lang]/(auth)/actions";
import type { AppDictionary } from "@/i18n/app";
import { Alert, Button, Field, Input } from "@/components/ui/primitives";
import { vaultSignal } from "@/components/app/VaultStage";

type Mode = "login" | "signup" | "reset" | "update";
type Props = {
  mode: Mode;
  lang: string;
  t: AppDictionary["auth"];
  action: (prev: AuthState, fd: FormData) => Promise<AuthState>;
};

export function AuthForm({ mode, lang, t, action }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const search = useSearchParams();
  const next = search.get("next") ?? "";
  const linkError = search.get("error") === "link";
  const copy = { login: t.login, signup: t.signup, reset: t.reset, update: t.update }[mode];
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  // Let the 3D vault react: bolts slide back in when the attempt fails.
  useEffect(() => { if (state?.error) vaultSignal("lock"); }, [state]);

  if (state?.message === "checkEmail") return <Alert tone="success">{t.signup.checkEmail}</Alert>;
  if (state?.message === "sent") return (
    <div className="space-y-4"><Alert tone="success">{t.reset.sent}</Alert><Link className="text-[13px] underline" href={`/${lang}/login`}>{t.reset.back}</Link></div>
  );

  return (
    <div>
      <h1 className="font-display text-[38px] leading-tight">{copy.title}</h1>
      {"sub" in copy && <p className="mt-2 text-[14px] text-muted">{copy.sub}</p>}
      <form
        action={formAction}
        onInput={() => vaultSignal("key")}
        onSubmit={(e) => {
          // Submit manually so the fields keep their values if sign-in fails (React resets form actions).
          e.preventDefault();
          vaultSignal("unlock");
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
        className="mt-8 grid gap-4"
      >
        <input type="hidden" name="next" value={next} />
        {linkError && <Alert>{t.errors.link}</Alert>}
        {state?.error && <Alert>{t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}</Alert>}
        {mode === "signup" && <Field label={t.fullName}><Input name="full_name" required autoComplete="name" maxLength={120} /></Field>}
        {mode !== "update" && <Field label={t.email}><Input name="email" type="email" required autoComplete="email" maxLength={320} /></Field>}
        {mode !== "reset" && (
          <Field label={t.password} hint={mode === "login" ? undefined : t.passwordHint}>
            <Input name="password" type="password" required minLength={mode === "login" ? 1 : 10} autoComplete={mode === "login" ? "current-password" : "new-password"} />
          </Field>
        )}
        <Button type="submit" disabled={pending} className="mt-2 py-2.5">{pending ? "…" : copy.submit}</Button>
      </form>
      <div className="mt-6 space-y-2 text-[13px] text-muted">
        {mode === "login" && (<>
          <p><Link className="underline hover:text-ink-900" href={`/${lang}/reset-password`}>{t.login.forgot}</Link></p>
          <p>{t.login.noAccount} <Link className="font-medium text-ink-900 underline" href={`/${lang}/signup${q}`}>{t.login.signupLink}</Link></p>
        </>)}
        {mode === "signup" && (<>
          <p>{t.signup.haveAccount} <Link className="font-medium text-ink-900 underline" href={`/${lang}/login${q}`}>{t.signup.loginLink}</Link></p>
          <p className="text-[12px]">
            {t.signup.terms}{" "}
            <a href={`/${lang}/legal/condiciones`} target="_blank" className="underline">{lang === "es" ? "Condiciones" : "Terms"}</a>
            {" · "}
            <a href={`/${lang}/legal/privacidad`} target="_blank" className="underline">{lang === "es" ? "Privacidad" : "Privacy"}</a>
          </p>
        </>)}
        {mode === "reset" && <Link className="underline" href={`/${lang}/login`}>{t.reset.back}</Link>}
      </div>
    </div>
  );
}
