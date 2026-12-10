import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { EXCLUSIVITY, MANDATE_TYPES, SIGNATURE } from "@/lib/forms";
import { Alert, Card, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { PageHeader, primaryLink } from "@/components/app/PageHeader";
import { saveMandate } from "../../module-actions";

async function Form({ lang, searchParams }: { lang: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getModuleDictionary(lang);
  const sp = await searchParams;
  const { supabase, org } = await requireOrg(lang);
  const { data: assets } = await supabase.from("assets").select("id, reference, name").eq("org_id", org.id).order("name").limit(500);
  if (!assets?.length) return <Card className="p-8 text-center"><p className="text-[14px] text-muted">{t.mandates.noAssets}</p><Link href={`/${lang}/app/assets/new`} className={`${primaryLink} mt-4`}>{t.assets.newTitle}</Link></Card>;
  const pre = typeof sp.asset === "string" ? sp.asset : "";
  const f = t.mandates.f;
  return (
    <ActionForm action={saveMandate.bind(null, lang, org.id)} errors={t.common.errors} submit={t.common.save} cancelHref={`/${lang}/app/mandates`} cancelLabel={t.common.cancel}>
      <Alert tone="info">{t.mandates.disclaimer}</Alert>
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label={`${f.asset} *`}>
          <Select name="asset_id" required defaultValue={pre}>{assets.map((a) => <option key={a.id} value={a.id}>{a.reference} · {a.name}</option>)}</Select>
        </Field></div>
        <Field label={`${f.reference} *`}><Input name="reference" required maxLength={40} placeholder="M-2026-001" /></Field>
        <Field label={f.type}><Select name="mandate_type">{MANDATE_TYPES.map((x) => <option key={x} value={x}>{t.mandateType[x]}</option>)}</Select></Field>
        <Field label={`${f.client} *`}><Input name="client_name" required maxLength={160} /></Field>
        <Field label={`${f.intermediary} *`}><Input name="intermediary_name" required maxLength={160} defaultValue={org.name} /></Field>
        <Field label={f.exclusivity}><Select name="exclusivity" defaultValue="unknown">{EXCLUSIVITY.map((x) => <option key={x} value={x}>{t.exclusivity[x]}</option>)}</Select></Field>
        <Field label={f.signature}><Select name="signature_status">{SIGNATURE.map((x) => <option key={x} value={x}>{t.signature[x]}</option>)}</Select></Field>
        <Field label={f.start}><Input name="start_date" type="date" /></Field>
        <Field label={f.end}><Input name="end_date" type="date" /></Field>
        <Field label={f.commission}><Input name="commission_pct" type="number" min={0} max={100} step="any" /></Field>
        <div className="sm:col-span-2"><Field label={f.scope}>
          <textarea name="scope_description" rows={3} maxLength={2000} className="w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] outline-none focus:border-ink-600" />
        </Field></div>
      </Card>
    </ActionForm>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/app/mandates/new">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div className="max-w-[860px]">
      <PageHeader title={t.mandates.newTitle} back={{ href: `/${lang}/app/mandates`, label: t.mandates.title }} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><Form lang={lang} searchParams={searchParams} /></Suspense>
    </div>
  );
}
