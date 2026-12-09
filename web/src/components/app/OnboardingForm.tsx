"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/[lang]/app/actions";
import type { AppDictionary } from "@/i18n/app";
import { Alert, Button, Field, Input, Select } from "@/components/ui/primitives";

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63);

const COUNTRIES: [string, string][] = [["ES", "España / Spain"], ["PT", "Portugal"], ["FR", "France"], ["GB", "United Kingdom"], ["AE", "UAE"], ["IT", "Italia"], ["DE", "Deutschland"], ["AD", "Andorra"], ["MA", "Maroc"], ["US", "United States"]];

export function OnboardingForm({ t, lang, errors, action }: { t: AppDictionary["onboarding"]; lang: string; errors: { generic: string }; action: (p: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <form action={formAction} className="grid gap-4">
      {state?.error && <Alert>{state.error === "taken" ? t.taken : errors.generic}</Alert>}
      <Field label={t.name}>
        <Input name="name" required minLength={2} maxLength={120} value={name} onChange={(e) => { setName(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} />
      </Field>
      <Field label={t.slug} hint={t.slugHint}>
        <Input name="slug" required pattern="[a-z0-9][a-z0-9\-]{1,62}" value={slug} onChange={(e) => { setTouched(true); setSlug(slugify(e.target.value)); }} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.country}><Select name="country" defaultValue="ES">{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select></Field>
        <Field label={t.language}><Select name="locale" defaultValue={lang}><option value="es">Español</option><option value="en">English</option></Select></Field>
      </div>
      <Button type="submit" disabled={pending} className="mt-2 py-2.5">{pending ? "…" : t.submit}</Button>
    </form>
  );
}
