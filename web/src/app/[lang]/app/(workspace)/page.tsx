import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getModuleDictionary } from "@/i18n/modules";
import { day, money } from "@/lib/format";
import { daysUntil, requireOrg } from "@/lib/session";
import { Figures, Panel, Skeleton } from "@/components/ui/primitives";
import { PageHeader, primaryLink, quietLink, td, th, tr } from "@/components/app/PageHeader";
import { buildAgenda, countInForce, todayInSpain, type AgendaItem } from "@/lib/agenda";
import { loadMatching } from "@/lib/match-data";
import { explain } from "@/lib/match-explain";
import { DemoDataCard } from "@/components/app/DemoDataCard";
import { clearDemoData, loadDemoData } from "./demo-actions";

async function Dashboard({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, supabase, userId, isAdmin } = await requireOrg(lang);
  const m = getModuleDictionary(lang);
  const count = { count: "exact" as const, head: true };
  // Viewers cannot read mandates. For them "no mandate" would only mean "not visible", so the agenda is not shown.
  const seesMandates = org.role !== "viewer";
  const [{ data: me }, { data: assetRows }, investors, { data: mandates }, { data: stages }, { data: deals }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase.from("assets").select("id, name, status").eq("org_id", org.id).order("name"),
    supabase.from("investors").select("id", count).eq("org_id", org.id),
    supabase.from("mandates").select("id, reference, end_date, asset_id").eq("org_id", org.id),
    supabase.from("deal_stages").select("id, name, position").eq("org_id", org.id).eq("kind", "open").order("position"),
    supabase.from("deals").select("stage_id, deal_value").eq("org_id", org.id),
  ]);
  const [{ data: recentDocs }, docCount, matching] = await Promise.all([
    supabase.from("documents").select("id, name, created_at").eq("org_id", org.id).order("created_at", { ascending: false }).limit(4),
    supabase.from("documents").select("id", count).eq("org_id", org.id),
    loadMatching(lang),
  ]);
  const topPairs = [...matching.pairs].sort((x, y) => y.score - x.score).slice(0, 5);
  const openStages = new Set((stages ?? []).map((s) => s.id));
  const openDeals = (deals ?? []).filter((d) => openStages.has(d.stage_id));
  const T = m.dashboard.today;
  const today = todayInSpain();
  const assets = assetRows ?? [];
  const agenda = seesMandates ? buildAgenda(assets, mandates ?? [], today) : [];
  const shown = agenda.slice(0, 6);
  const of = (kind: string) => agenda.filter((x) => x.kind === kind).length;
  const headline = !seesMandates ? T.plain : assets.length === 0 ? T.start
    : of("expired") ? T.expired(of("expired")) : of("soon") ? T.soon(of("soon")) : of("missing") ? T.missing(of("missing")) : agenda.length ? T.plain : T.calm;
  const inForce = countInForce(mandates ?? [], today);
  const pipelineValue = money(openDeals.reduce((n, d) => n + Number(d.deal_value ?? 0), 0), lang);
  const kpis = [
    { label: m.dashboard.kpis.assets, value: assets.filter((x) => x.status === "active").length, href: "assets" },
    ...(seesMandates ? [{ label: m.dashboard.kpis.mandates, value: inForce, href: "mandates" }] : []),
    { label: m.dashboard.kpis.investors, value: investors.count ?? 0, href: "investors" },
    { label: m.dashboard.kpis.deals, value: openDeals.length, href: "pipeline" },
  ].map((k) => ({ ...k, href: `/${lang}/app/${k.href}` }));
  const byStage = (stages ?? []).map((st) => {
    const ds = openDeals.filter((d) => d.stage_id === st.id);
    const name = (st.name as Record<string, string>)?.[lang] ?? (st.name as Record<string, string>)?.en ?? "—";
    return { id: st.id, name, n: ds.length, value: ds.reduce((x, d) => x + Number(d.deal_value ?? 0), 0) };
  }).filter((x) => x.n > 0);
  const maxV = Math.max(1, ...byStage.map((x) => x.value));
  const daysLeft = org.trial_ends_at ? daysUntil(org.trial_ends_at) : null;
  const firstName = me?.full_name?.split(" ")[0];

  const plan = org.plan ? org.plan.charAt(0).toUpperCase() + org.plan.slice(1) : "—";
  const date = new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(today));
  const sub = [`${t.dashboard.welcome}${firstName ? `, ${firstName}` : ""}`, date, `${t.dashboard.plan} ${plan}`, org.subscription_status === "trialing" && daysLeft !== null ? t.dashboard.trial(daysLeft) : null].filter(Boolean).join(" · ");
  const empty = "px-3 py-3 text-[13px] text-muted";

  const row = (x: AgendaItem) => {
    const missing = x.kind === "missing";
    return (
      <li key={x.key} data-kind={x.kind} className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-4 gap-y-0.5 border-b border-line py-2.5 sm:grid-cols-[104px_minmax(0,1fr)_auto]">
        <span className={`text-[16px] font-semibold tabular-nums ${x.kind === "later" ? "" : "text-wax"}`}>{missing ? T.tagMissing : x.kind === "expired" ? T.tagExpired : T.days(x.days!)}</span>
        <span className="min-w-0">
          <span className="block font-semibold">{missing ? T.register(x.asset) : T.renew(x.asset)}</span>
          <span className="block text-muted">{missing ? T.noMandate : (x.kind === "expired" ? T.expiredOn : T.expiresOn)(x.reference!, day(x.end, lang))}</span>
        </span>
        <Link href={missing ? `/${lang}/app/mandates/new?asset=${x.assetId}` : `/${lang}/app/assets/${x.assetId}`} className="flex min-h-8 items-center font-semibold underline underline-offset-3 max-sm:col-start-2 max-sm:justify-self-start">{missing ? T.add : T.open}<span className="sr-only">: {x.asset}</span></Link>
      </li>
    );
  };

  return (
    <div className="grid gap-4">
      <div className="-mb-4">
        <PageHeader title={headline} sub={sub}
          action={org.role !== "viewer" ? <Link href={`/${lang}/app/documents`} className={primaryLink}>{m.documents.uploadCta}</Link> : undefined} />
      </div>

      {!seesMandates ? <p className="text-muted">{T.viewer}</p> : assets.length > 0 && (
        <section aria-label={T.list}>
          {shown.length === 0 ? <p className="border-t-2 border-ink-900 pt-3 text-muted">{T.calmBody}</p> : (
            <ul className="border-t-2 border-ink-900" data-testid="agenda">{shown.map(row)}</ul>
          )}
          {agenda.length > shown.length && (
            <details>
              <summary className="cursor-pointer py-2.5 font-semibold">{T.more(agenda.length - shown.length)}</summary>
              <ul className="border-t border-line">{agenda.slice(shown.length).map(row)}</ul>
            </details>
          )}
        </section>
      )}

      {assets.length === 0 && (
        <Panel title={t.dashboard.nextTitle}>
          <ol className="grid gap-x-6 gap-y-3 px-3 py-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {t.dashboard.steps.map((s, i) => (
              <li key={s.t}>
                <span className="text-muted">{i + 1}.</span>{" "}
                {s.ready && s.href ? <Link href={`/${lang}/app/${s.href}`} className="font-medium hover:underline">{s.t}</Link> : <span className="font-medium">{s.t} <span className="text-[12px] text-muted">{t.dashboard.soon}</span></span>}
                <p className="text-[12px] text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </Panel>
      )}

      {assets.length > 0 && <Figures items={kpis} className={seesMandates ? "sm:grid-cols-4" : "sm:grid-cols-3"} />}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.37fr)_minmax(0,1fr)]">
        <Panel title={openDeals.length ? m.dashboard.pipelineTitle(pipelineValue, openDeals.length) : m.dashboard.kpis.deals} action={<Link href={`/${lang}/app/pipeline`} className={quietLink}>{m.dashboard.pipelineCta}</Link>}>
          {byStage.length === 0 ? <p className={empty}>{m.dashboard.pipelineEmpty}</p> : (
            <ul className="px-3 py-1.5">
              {byStage.map((x) => (
                <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-1.5 sm:grid-cols-[170px_minmax(0,1fr)_84px]">
                  <span>{x.name}{x.n > 1 && <span className="text-muted"> ({x.n})</span>}</span>
                  <span className="max-sm:col-span-2 max-sm:row-start-2"><span className="block h-4 bg-ink-950" style={{ width: `${Math.max(1, (x.value / maxV) * 100)}%` }} aria-hidden="true" /></span>
                  <span className="text-right font-semibold tabular-nums">{money(x.value, lang)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

          <Panel title={m.documents.recent} action={<Link href={`/${lang}/app/documents`} className={quietLink}>{m.documents.viewAll} ({docCount.count ?? 0})</Link>}>
            {(recentDocs ?? []).length === 0 ? <p className={empty}>{m.documents.empty}</p> : (
              <table className="w-full table-fixed">
                <thead><tr><th className={th}>{m.documents.cols.name}</th><th className={`${th} w-20 text-right`}>{m.documents.cols.date}</th></tr></thead>
                <tbody>
                  {(recentDocs ?? []).map((d) => (
                    <tr key={d.id} className={tr}>
                      <td className={td}><a href={`/${lang}/app/documents/${d.id}/open`} target="_blank" rel="noopener" title={d.name} className="block truncate font-medium hover:underline">{d.name}</a></td>
                      <td className={`${td} whitespace-nowrap text-right text-[12px] text-muted`}>{new Date(d.created_at).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "short", timeZone: "Europe/Madrid" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
      </div>

      <Panel title={m.matching.topTitle} action={<Link href={`/${lang}/app/matching`} className={quietLink}>{m.matching.viewAll}</Link>}>
        {topPairs.length === 0 ? <p className={empty}>{matching.withCriteria === 0 ? m.matching.noInvestors : m.matching.none}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className={`${th} w-16 text-right`}>{m.matching.score}</th><th className={th}>{m.matching.investor}</th><th className={th}>{m.documents.cols.asset}</th><th className={`${th} hidden md:table-cell`}>{m.dashboard.cols.reason}</th></tr></thead>
              <tbody>
                {topPairs.map((p) => {
                  const first = p.reasons.find((r) => r.key === "ticket") ?? p.reasons.find((r) => r.ok);
                  return (
                    <tr key={p.asset.id + p.investor_id} className={tr}>
                      <td className={`${td} text-right font-semibold tabular-nums`}>{p.score}</td>
                      <td className={td}><Link href={`/${lang}/app/investors/${p.investor_id}`} className="font-medium hover:underline">{p.investor.name}</Link></td>
                      <td className={td}><Link href={`/${lang}/app/assets/${p.asset.id}`} className="font-medium hover:underline">{p.asset.name}</Link></td>
                      <td className={`${td} hidden text-[12px] text-muted md:table-cell`}>{first && explain(first, lang, m.categories, m.strategies)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {isAdmin && <DemoDataCard t={m.dashboard.demo} load={loadDemoData.bind(null, lang)} clear={clearDemoData.bind(null, lang)} />}

    </div>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-64 w-full" /></div>}>
      <Dashboard lang={lang} />
    </Suspense>
  );
}
