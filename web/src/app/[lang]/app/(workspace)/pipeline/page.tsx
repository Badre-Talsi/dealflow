import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { money } from "@/lib/format";
import { Card, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/ActionForm";
import { PageHeader } from "@/components/app/PageHeader";
import { createDeal, moveDeal } from "../module-actions";

type Stage = { id: string; name: Record<string, string>; position: number; kind: string };

async function Board({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang);
  const { supabase, org } = await requireOrg(lang);
  const [{ data: stages }, { data: deals }, { data: assets }] = await Promise.all([
    supabase.from("deal_stages").select("id, name, position, kind").eq("org_id", org.id).order("position"),
    supabase.from("deals").select("id, title, deal_value, commission_pct, currency, stage_id, asset:assets(id, name)").eq("org_id", org.id).limit(500),
    supabase.from("assets").select("id, reference, name").eq("org_id", org.id).order("name").limit(500),
  ]);
  const st = (stages ?? []) as Stage[];
  const name = (s: Stage) => s.name[lang] ?? s.name.en;
  const all = deals ?? [];
  const openIds = new Set(st.filter((s) => s.kind === "open").map((s) => s.id));
  const open = all.filter((d) => openIds.has(d.stage_id));
  const total = open.reduce((n, d) => n + Number(d.deal_value ?? 0), 0);
  const fees = open.reduce((n, d) => n + Number(d.deal_value ?? 0) * Number(d.commission_pct ?? 0) / 100, 0);

  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><div className="text-[11.5px] uppercase tracking-[0.06em] text-muted">{t.dashboard.kpis.deals}</div><div className="mt-1 text-[24px] font-medium tracking-tight tabular-nums">{open.length}</div></Card>
        <Card className="p-4"><div className="text-[11.5px] uppercase tracking-[0.06em] text-muted">{t.pipeline.total}</div><div className="mt-1 text-[24px] font-medium tracking-tight tabular-nums">{money(total, lang)}</div></Card>
        <Card className="p-4"><div className="text-[11.5px] uppercase tracking-[0.06em] text-muted">{t.pipeline.fees}</div><div className="mt-1 text-[24px] font-medium tracking-tight tabular-nums">{money(fees, lang)}</div></Card>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-4">
        <div className="flex gap-3">
          {st.map((s) => {
            const col = all.filter((d) => d.stage_id === s.id);
            return (
              <section key={s.id} className="w-[250px] shrink-0 rounded-lg border border-line bg-mist/60 p-2.5" aria-label={name(s)}>
                <header className="mb-2 flex items-center justify-between px-1 text-[12px] font-medium">
                  <span className={s.kind === "won" ? "text-verified" : s.kind === "lost" ? "text-danger" : ""}>{name(s)}</span><span className="text-muted">{col.length}</span>
                </header>
                <div className="grid grid-cols-1 gap-2">
                  {col.map((d) => {
                    const asset = (Array.isArray(d.asset) ? d.asset[0] : d.asset) as { id: string; name: string } | null;
                    return (
                      <Card key={d.id} className="min-w-0 p-3">
                        <div className="text-[13.5px] font-medium leading-snug">{d.title}</div>
                        {asset && <Link href={`/${lang}/app/assets/${asset.id}`} className="text-[12px] text-muted hover:underline">{asset.name}</Link>}
                        <div className="mt-1.5 text-[12.5px] tabular-nums">{money(d.deal_value, lang, d.currency)}</div>
                        <form action={moveDeal} className="mt-2 flex gap-1">
                          <input type="hidden" name="id" value={d.id} />
                          <select name="stage_id" defaultValue={s.id} aria-label={t.pipeline.move} className="min-w-0 flex-1 rounded border border-line bg-white px-1.5 py-1 text-[12px]">
                            {st.map((o) => <option key={o.id} value={o.id}>{name(o)}</option>)}
                          </select>
                          <button className="rounded bg-ink-900 px-2 text-[12px] text-paper">{t.pipeline.move}</button>
                        </form>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <Card className="mt-6 max-w-[860px] p-6">
        <h2 className="mb-4 text-[15px] font-medium">{t.pipeline.newDeal}</h2>
        {(assets ?? []).length === 0 ? <p className="text-[13.5px] text-muted">{t.mandates.noAssets}</p> : (
          <ActionForm action={createDeal.bind(null, lang, org.id)} errors={t.common.errors} submit={t.pipeline.newDeal} className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t.pipeline.f.asset} *`}><Select name="asset_id" required>{assets!.map((a) => <option key={a.id} value={a.id}>{a.reference} · {a.name}</option>)}</Select></Field>
            <Field label={`${t.pipeline.f.title} *`}><Input name="title" required maxLength={160} /></Field>
            <Field label={t.pipeline.f.value}><Input name="deal_value" type="number" min={0} step="any" /></Field>
            <Field label={t.pipeline.f.commission}><Input name="commission_pct" type="number" min={0} max={100} step="any" /></Field>
            <Field label={t.pipeline.f.close}><Input name="expected_close" type="date" /></Field>
          </ActionForm>
        )}
      </Card>
    </>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/pipeline">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div>
      <PageHeader title={t.pipeline.title} sub={t.pipeline.sub} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><Board lang={lang} /></Suspense>
    </div>
  );
}
