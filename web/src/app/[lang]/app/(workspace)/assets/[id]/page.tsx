import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { day, money, pct } from "@/lib/format";
import { rankAll, type MatchCriteria } from "@/lib/matching";
import { Reasons, ScoreRing } from "@/components/app/MatchRow";
import { Badge, Card, Field, Input, Skeleton } from "@/components/ui/primitives";
import { ActionForm, ConfirmButton } from "@/components/app/ActionForm";
import { PageHeader, primaryLink } from "@/components/app/PageHeader";
import { createDeal, deleteAsset } from "../../module-actions";


async function Detail({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: raw, id } = await params;
  if (!hasLocale(raw)) notFound();
  const lang: Locale = raw;
  const t = getModuleDictionary(lang);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, org, isAdmin, userId } = await requireOrg(lang);
  const { data: a } = await supabase.from("assets").select("*").eq("id", id).eq("org_id", org.id).maybeSingle();
  if (!a) notFound();

  const [{ data: assigned }, { data: conf }, { data: mandates }, { data: deals }, { data: criteria }, { data: dnc }] = await Promise.all([
    supabase.from("asset_assignments").select("user_id").eq("asset_id", id).eq("user_id", userId).maybeSingle(),
    supabase.from("asset_confidential").select("exact_address, owner_name, seller_name").eq("asset_id", id).maybeSingle(),
    supabase.from("mandate_alerts").select("id, reference, end_date, alert, verification").eq("asset_id", id),
    supabase.from("deals").select("id, title, deal_value, currency, stage:deal_stages(name)").eq("asset_id", id),
    supabase.from("investor_criteria").select("investor_id, categories, countries, regions, strategies, min_ticket, max_ticket, min_yield_pct, source").eq("org_id", org.id),
    supabase.from("investors").select("id").eq("org_id", org.id).eq("relationship_status", "do_not_contact"),
  ]);
  const canSee = isAdmin || Boolean(assigned);
  const blocked = new Set((dnc ?? []).map((x) => x.id));
  const ranked = rankAll(a, ((criteria ?? []) as MatchCriteria[]).filter((c) => !blocked.has(c.investor_id)));
  const matches = [...ranked.good.slice(0, 8), ...ranked.near.slice(0, 3)];
  const { data: invs } = matches.length
    ? await supabase.from("investors").select("id, name, company, relationship_status").in("id", matches.map((m) => m.investor_id))
    : { data: [] as { id: string; name: string; company: string | null; relationship_status: string }[] };
  const invMap = new Map((invs ?? []).map((i) => [i.id, i]));
  const kv = (k: string, v: React.ReactNode) => (
    <div><dt className="text-[11.5px] uppercase tracking-[0.06em] text-muted">{k}</dt><dd className="mt-1 text-[14px]">{v || "—"}</dd></div>
  );

  return (
    <>
      <PageHeader
        title={a.name}
        sub={`${a.reference} · ${t.categories[a.category]} · ${[a.city, a.country_code].filter(Boolean).join(", ")}`}
        back={{ href: `/${lang}/app/assets`, label: t.assets.title }}
        action={<Link href={`/${lang}/app/assets/${id}/edit`} className={primaryLink}>{t.common.edit}</Link>}
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-5">
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2"><Badge tone={a.status === "active" ? "verified" : "neutral"}>{t.assetStatus[a.status]}</Badge>{a.property_type && <Badge>{a.property_type}</Badge>}{((a.strategies ?? []) as string[]).map((s) => <Badge key={s} tone="brass">{t.strategies[s] ?? s}</Badge>)}</div>
            <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
              {kv(t.assets.f.asking_price, money(a.asking_price, lang, a.currency))}
              {kv(t.assets.f.yield, a.yield_pct === null ? "" : pct(a.yield_pct, lang))}
              {kv(t.assets.f.occupancy, a.occupancy_pct === null ? "" : pct(a.occupancy_pct, lang))}
              {kv(t.assets.f.units, a.units)}
              {kv(t.assets.f.surface, a.surface_sqm ? `${Number(a.surface_sqm).toLocaleString(lang)} m²` : "")}
              {kv(t.assets.f.region, a.region)}
            </dl>
            {a.internal_notes && <p className="mt-5 whitespace-pre-wrap border-t border-line pt-4 text-[13.5px] text-muted">{a.internal_notes}</p>}
          </Card>

          <Card className="p-6">
            <h2 className="text-[15px] font-medium">🔒 {t.assets.sections.confidential}</h2>
            {canSee ? (
              <dl className="mt-4 grid gap-5 sm:grid-cols-3">
                {kv(t.assets.f.owner_name, conf?.owner_name)}{kv(t.assets.f.seller_name, conf?.seller_name)}{kv(t.assets.f.exact_address, conf?.exact_address)}
              </dl>
            ) : <p className="mt-3 flex items-center gap-2 text-[13.5px] text-muted"><span className="inline-block h-3 w-24 rounded-sm bg-ink-900" aria-hidden />{t.assets.confidentialHidden}</p>}
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between"><h2 className="text-[15px] font-medium">{t.assets.mandates}</h2>
              <Link href={`/${lang}/app/mandates/new?asset=${id}`} className="text-[13px] font-medium text-brass hover:underline">+ {t.assets.addMandate}</Link></div>
            {(mandates ?? []).length === 0 ? <p className="mt-3 text-[13.5px] text-muted">{t.assets.noMandates}</p> : (
              <ul className="mt-3 divide-y divide-line">
                {mandates!.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13.5px]">
                    <span className="font-mono text-[12px]">{m.reference}</span>
                    <span className="text-muted">{day(m.end_date, lang)}</span>
                    <span className="flex gap-1.5"><Badge tone={m.alert === "ok" ? "verified" : m.alert === "no_end_date" ? "neutral" : "warning"}>{t.alerts[m.alert]}</Badge><Badge>{t.verification[m.verification]}</Badge></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-[15px] font-medium">{t.assets.matches}</h2>
            <p className="mt-1 text-[12.5px] text-muted">{t.assets.matchesHint}</p>
            {matches.length === 0 ? <p className="mt-3 text-[13.5px] text-muted">{t.assets.noMatches}</p> : (
              <ul className="mt-3 divide-y divide-line">
                {matches.map((m) => {
                  const inv = invMap.get(m.investor_id);
                  return (
                    <li key={m.investor_id} className="flex gap-4 py-4" data-testid="match-row">
                      <ScoreRing score={m.score} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/${lang}/app/investors/${m.investor_id}`} className="text-[14px] font-medium hover:underline">{inv?.name ?? "—"}</Link>
                        {inv?.company && <span className="text-[13px] text-muted"> · {inv.company}</span>}
                        <span className="ml-2"><Badge tone={m.source === "stated_by_investor" ? "verified" : "brass"}>{t.criteriaSource[m.source]}</Badge></span>
                        {m.near && <span className="ml-1"><Badge tone="warning">{t.matching.stats.near}</Badge></span>}
                        <Reasons reasons={m.reasons} lang={lang} cats={t.categories} strat={t.strategies} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card className="p-6">
            <h2 className="text-[15px] font-medium">{t.assets.deals}</h2>
            {(deals ?? []).length > 0 && (
              <ul className="mt-3 grid gap-2 text-[13.5px]">
                {deals!.map((d) => {
                  const stage = (Array.isArray(d.stage) ? d.stage[0] : d.stage) as { name: Record<string, string> } | null;
                  return <li key={d.id}><Link href={`/${lang}/app/pipeline`} className="font-medium hover:underline">{d.title}</Link><div className="text-[12px] text-muted">{stage?.name?.[lang] ?? stage?.name?.en} · {money(d.deal_value, lang, d.currency)}</div></li>;
                })}
              </ul>
            )}
            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-3 text-[13px] font-medium">{t.assets.createDeal}</p>
              <ActionForm action={createDeal.bind(null, lang, org.id)} errors={t.common.errors} submit={t.pipeline.newDeal} className="grid gap-3">
                <input type="hidden" name="asset_id" value={id} />
                <Field label={t.pipeline.f.title}><Input name="title" required maxLength={160} defaultValue={a.name} /></Field>
                <Field label={t.pipeline.f.value}><Input name="deal_value" type="number" min={0} step="any" defaultValue={a.asking_price ?? ""} /></Field>
                <Field label={t.pipeline.f.commission}><Input name="commission_pct" type="number" min={0} max={100} step="any" /></Field>
              </ActionForm>
            </div>
          </Card>
          {isAdmin && (
            <form action={deleteAsset.bind(null, lang)} className="px-1">
              <input type="hidden" name="id" value={id} />
              <ConfirmButton label={t.common.delete} confirm={t.common.deleteConfirm} />
            </form>
          )}
        </div>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/[lang]/app/assets/[id]">) {
  return <Suspense fallback={<Skeleton className="h-96 w-full" />}><Detail params={params} /></Suspense>;
}
