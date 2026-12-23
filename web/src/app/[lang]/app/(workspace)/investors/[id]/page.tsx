import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { COUNTRY_OPTIONS, getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { day, money } from "@/lib/format";
import { CATEGORIES, CRITERIA_SOURCE, STRATEGIES } from "@/lib/forms";
import { Badge, Card, CheckOption, Field, Input, Panel, Select, Skeleton } from "@/components/ui/primitives";
import { ActionForm, ConfirmButton } from "@/components/app/ActionForm";
import { PageHeader, secondaryLink } from "@/components/app/PageHeader";
import { addCriteria, deleteCriteria, deleteInvestor } from "../../module-actions";
import { loadMatching } from "@/lib/match-data";
import { MatchRow } from "@/components/app/MatchRow";

const Checks = ({ legend, name, options }: { legend: string; name: string; options: [string, string][] }) => (
  <fieldset>
    <legend className="mb-1 text-[12px] font-medium text-ink-800">{legend}</legend>
    <div className="flex flex-wrap gap-1">{options.map(([v, label]) => <CheckOption key={v} name={name} value={v} label={label} />)}</div>
  </fieldset>
);

async function Detail({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  if (!hasLocale(raw)) notFound();
  const lang: Locale = raw;
  const t = getModuleDictionary(lang);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, isAdmin } = await requireOrg(lang);
  const [{ data: i }, { data: criteria }] = await Promise.all([
    supabase.from("investors").select("*").eq("id", id).eq("org_id", org.id).maybeSingle(),
    supabase.from("investor_criteria").select("*").eq("investor_id", id).order("created_at"),
  ]);
  if (!i) notFound();
  const fits = (await loadMatching(lang)).pairs.filter((p) => p.investor_id === id).sort((x, y) => y.score - x.score);
  const kv = (k: string, v: React.ReactNode) => <div className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="break-words">{v || "—"}</dd></div>;
  const c = t.investors.c;
  return (
    <>
      <PageHeader title={i.name} sub={[i.company, t.investorType[i.investor_type ?? "other"]].filter(Boolean).join(" · ")}
        back={{ href: `/${lang}/app/investors`, label: t.investors.title }}
        action={<Link href={`/${lang}/app/investors/${id}/edit`} className={secondaryLink}>{t.common.edit}</Link>} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4">
          <Card className="p-3">
            <div className="mb-2"><Badge tone={i.relationship_status === "do_not_contact" ? "warning" : "neutral"}>{t.relationship[i.relationship_status]}</Badge></div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
              {kv(t.investors.f.contact, i.contact_person)}{kv(t.investors.f.email, i.email)}{kv(t.investors.f.phone, i.phone_e164)}
              {kv(t.investors.f.country, i.country_code)}{kv(t.investors.f.source, i.source)}{kv(t.investors.f.followup, day(i.next_follow_up_at, lang))}
            </dl>
            {i.internal_notes && <p className="mt-3 whitespace-pre-wrap border-t border-line pt-2.5 text-muted">{i.internal_notes}</p>}
          </Card>
          <Panel title={t.investors.criteria}>
            {(criteria ?? []).length === 0 ? <p className="px-3 py-2.5 text-muted">{t.investors.noCriteria}</p> : (
              <ul className="divide-y divide-line">
                {criteria!.map((k) => (
                  <li key={k.id} className="grid gap-0.5 px-3 py-2">
                    <div className="font-medium">
                      {[(k.categories as string[]).map((x) => t.categories[x]), k.countries as string[], (k.strategies as string[]).map((x) => t.strategies[x] ?? x)].map((g) => g.join(", ")).filter(Boolean).join(" · ")}
                    </div>
                    <div className="text-muted">
                      {c.min}: {money(k.min_ticket, lang)} · {c.max}: {money(k.max_ticket, lang)}
                      {k.min_yield_pct !== null && <> · {c.minYield}: {k.min_yield_pct} %</>}
                      {(k.regions as string[] | null)?.length ? <> · {c.regions}: {(k.regions as string[]).join(", ")}</> : null}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px]"><Badge >{t.criteriaSource[k.source]}</Badge>{k.evidence && <span className="ml-2 text-muted">{k.evidence}</span>}</span>
                      <form action={deleteCriteria}><input type="hidden" name="id" value={k.id} /><ConfirmButton label={t.common.delete} confirm={t.common.deleteConfirm} className="text-[12px]" /></form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={t.matching.fitsTitle}>
            <p className="px-3 pt-2 text-[12px] text-muted">{t.matching.disclaimer}</p>
            {i.relationship_status === "do_not_contact" ? <p className="px-3 py-2.5 text-muted">{t.matching.doNotContact}</p>
              : fits.length === 0 ? <p className="px-3 py-2.5 text-muted">{(criteria ?? []).length ? t.matching.noFits : t.investors.noCriteria}</p> : (
              <ul className="divide-y divide-line">
                {fits.slice(0, 8).map((p) => (
                  <MatchRow narrow key={p.asset.id} score={p.score} title={p.asset.name} sub={`${p.asset.reference} · ${money(p.asset.asking_price, lang)}`}
                    href={`/${lang}/app/assets/${p.asset.id}`} reasons={p.reasons} lang={lang} cats={t.categories} strat={t.strategies} />
                ))}
              </ul>
            )}
          </Panel>
          {isAdmin && <form action={deleteInvestor.bind(null, lang)} className="px-1"><input type="hidden" name="id" value={id} /><ConfirmButton label={t.common.delete} confirm={t.common.deleteConfirm} /></form>}
        </div>
        <Panel title={t.investors.addCriteria}><div className="p-3">
          <ActionForm action={addCriteria.bind(null, org.id, id)} errors={t.common.errors} submit={t.investors.addCriteria} className="grid gap-3" resetOnOk>
            <Checks legend={c.categories} name="categories" options={CATEGORIES.map((x) => [x, t.categories[x]])} />
            <Checks legend={c.countries} name="countries" options={COUNTRY_OPTIONS} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={c.min}><Input name="min_ticket" type="number" min={0} step="any" /></Field>
              <Field label={c.max}><Input name="max_ticket" type="number" min={0} step="any" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={c.minYield}><Input name="min_yield_pct" type="number" min={0} max={100} step="0.1" /></Field>
              <Field label={c.regions} hint={c.regionsHint}><Input name="regions" maxLength={300} /></Field>
            </div>
            <Checks legend={c.strategies} name="strategies" options={STRATEGIES.map((x) => [x, t.strategies[x]])} />
            <Field label={`${c.source} *`}><Select name="source" required defaultValue="">
              <option value="" disabled>—</option>
              {CRITERIA_SOURCE.map((x) => <option key={x} value={x}>{t.criteriaSource[x]}</option>)}
            </Select></Field>
            <Field label={c.evidence} hint={c.evidenceHint}><Input name="evidence" maxLength={300} /></Field>
          </ActionForm>
        </div></Panel>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/[lang]/app/investors/[id]">) {
  return <Suspense fallback={<Skeleton className="h-96 w-full" />}><Detail params={params} /></Suspense>;
}
