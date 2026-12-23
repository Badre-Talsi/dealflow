import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getModuleDictionary } from "@/i18n/modules";
import { day, money } from "@/lib/format";
import { daysUntil, requireOrg } from "@/lib/session";
import { Badge, Figures, Panel, Skeleton } from "@/components/ui/primitives";
import { PageHeader, primaryLink, quietLink, td, th, tr } from "@/components/app/PageHeader";
import { loadMatching } from "@/lib/match-data";
import { explain } from "@/lib/match-explain";
import { DemoDataCard } from "@/components/app/DemoDataCard";
import { clearDemoData, loadDemoData } from "./demo-actions";

async function Dashboard({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, supabase, userId, isAdmin } = await requireOrg(lang);
  const m = getModuleDictionary(lang);
  const count = { count: "exact" as const, head: true };
  const [{ data: me }, assets, investors, { data: alerts }, { data: stages }, { data: deals }, members] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase.from("assets").select("id", count).eq("org_id", org.id).eq("status", "active"),
    supabase.from("investors").select("id", count).eq("org_id", org.id),
    supabase.from("mandate_alerts").select("id, reference, end_date, alert, asset_id").eq("org_id", org.id),
    supabase.from("deal_stages").select("id, name, position").eq("org_id", org.id).eq("kind", "open").order("position"),
    supabase.from("deals").select("stage_id, deal_value").eq("org_id", org.id),
    supabase.from("memberships").select("user_id", count).eq("org_id", org.id),
  ]);
  const [{ data: recentDocs }, docCount, matching] = await Promise.all([
    supabase.from("documents").select("id, name, created_at").eq("org_id", org.id).order("created_at", { ascending: false }).limit(4),
    supabase.from("documents").select("id", count).eq("org_id", org.id),
    loadMatching(lang),
  ]);
  const topPairs = [...matching.pairs].sort((x, y) => y.score - x.score).slice(0, 5);
  const openStages = new Set((stages ?? []).map((s) => s.id));
  const openDeals = (deals ?? []).filter((d) => openStages.has(d.stage_id));
  const attention = (alerts ?? []).filter((a) => a.alert === "expired" || a.alert === "expiring_30d" || a.alert === "expiring_60d");
  const cols = m.dashboard.cols;
  const kpis = [
    { label: m.dashboard.kpis.assets, value: assets.count ?? 0, href: "assets" },
    { label: m.dashboard.kpis.mandates, value: (alerts ?? []).filter((a) => a.alert !== "expired").length, href: "mandates" },
    { label: m.dashboard.kpis.expiring, value: <>{attention.length}{attention.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden="true" />}</>, href: "mandates" },
    { label: m.dashboard.kpis.investors, value: investors.count ?? 0, href: "investors" },
    { label: m.dashboard.kpis.deals, value: openDeals.length, href: "pipeline" },
    { label: m.dashboard.kpis.pipeline, value: money(openDeals.reduce((n, d) => n + Number(d.deal_value ?? 0), 0), lang), href: "pipeline" },
  ].map((k) => ({ ...k, href: `/${lang}/app/${k.href}` }));
  const byStage = (stages ?? []).map((st) => {
    const ds = openDeals.filter((d) => d.stage_id === st.id);
    const name = (st.name as Record<string, string>)?.[lang] ?? (st.name as Record<string, string>)?.en ?? "—";
    return { id: st.id, name, n: ds.length, value: ds.reduce((x, d) => x + Number(d.deal_value ?? 0), 0) };
  }).filter((x) => x.n > 0);
  const maxV = Math.max(1, ...byStage.map((x) => x.value));
  const sec = m.dashboard.security;
  const securityRows: [string, string, boolean?][] = [
    [sec.members, String(members.count ?? "—")],
    [sec.isolation, sec.isolationOn, true],
    [sec.region, sec.regionValue],
    [sec.transport, sec.transportValue, true],
  ];
  const daysLeft = org.trial_ends_at ? daysUntil(org.trial_ends_at) : null;
  const firstName = me?.full_name?.split(" ")[0];

  const plan = org.plan ? org.plan.charAt(0).toUpperCase() + org.plan.slice(1) : "—";
  const sub = [`${t.dashboard.plan} ${plan}`, t.team.roles[org.role], org.subscription_status === "trialing" && daysLeft !== null ? t.dashboard.trial(daysLeft) : null].filter(Boolean).join(" · ");
  const empty = "px-3 py-3 text-[13px] text-muted";

  return (
    <div className="grid gap-4">
      <div className="-mb-4">
        <PageHeader title={`${t.dashboard.welcome}${firstName ? `, ${firstName}` : ""}`} sub={sub}
          action={org.role !== "viewer" ? <Link href={`/${lang}/app/documents`} className={primaryLink}>{m.documents.uploadCta}</Link> : undefined} />
      </div>
      <Figures items={kpis} className="md:grid-cols-3 xl:grid-cols-6" />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.37fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Panel title={m.dashboard.alertsTitle}>
            {attention.length === 0 ? <p className={empty}>{m.dashboard.noAlerts}</p> : (
              <table className="w-full">
                <thead><tr><th className={th}>{m.mandates.cols.ref}</th><th className={th}>{m.mandates.cols.end}</th><th className={th}>{cols.state}</th></tr></thead>
                <tbody>
                  {attention.map((a) => (
                    <tr key={a.id} className={tr}>
                      <td className={td}><Link href={`/${lang}/app/assets/${a.asset_id}`} className="font-medium hover:underline">{a.reference}</Link></td>
                      <td className={`${td} whitespace-nowrap tabular-nums`}>{day(a.end_date, lang)}</td>
                      <td className={td}><Badge tone="warning">{m.alerts[a.alert]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title={m.dashboard.pipelineTitle} action={<Link href={`/${lang}/app/pipeline`} className={quietLink}>{m.dashboard.pipelineCta}</Link>}>
            {byStage.length === 0 ? <p className={empty}>{m.dashboard.pipelineEmpty}</p> : (
              <table className="w-full">
                <thead><tr><th className={th}>{cols.stage}</th><th className={`${th} text-right`}>{cols.count}</th><th className={`${th} text-right`}>{cols.value}</th><th className={`${th} hidden w-[34%] sm:table-cell`}>{cols.compare}</th></tr></thead>
                <tbody>
                  {byStage.map((x) => (
                    <tr key={x.id} className={tr}>
                      <td className={td}>{x.name}</td>
                      <td className={`${td} text-right tabular-nums`}>{x.n}</td>
                      <td className={`${td} whitespace-nowrap text-right tabular-nums`}>{money(x.value, lang)}</td>
                      <td className={`${td} hidden sm:table-cell`}><div className="h-1.5 rounded-sm bg-ink-800" style={{ width: `${Math.max(2, (x.value / maxV) * 100)}%` }} aria-hidden="true" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>

        <div className="grid min-w-0 gap-4">
          <Panel title={m.documents.recent} action={<Link href={`/${lang}/app/documents`} className={quietLink}>{m.documents.viewAll} ({docCount.count ?? 0})</Link>}>
            {(recentDocs ?? []).length === 0 ? <p className={empty}>{m.documents.empty}</p> : (
              <table className="w-full table-fixed">
                <thead><tr><th className={th}>{m.documents.cols.name}</th><th className={`${th} w-20 text-right`}>{m.documents.cols.date}</th></tr></thead>
                <tbody>
                  {(recentDocs ?? []).map((d) => (
                    <tr key={d.id} className={tr}>
                      <td className={td}><a href={`/${lang}/app/documents/${d.id}/open`} target="_blank" rel="noopener" title={d.name} className="block truncate font-medium hover:underline">{d.name}</a></td>
                      <td className={`${td} whitespace-nowrap text-right text-[12px] text-muted`}>{new Date(d.created_at).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title={m.dashboard.securityTitle}>
            <table className="w-full">
              <thead><tr><th className={th}>{cols.control}</th><th className={th}>{cols.status}</th></tr></thead>
              <tbody>
                {securityRows.map(([k, v, on]) => (
                  <tr key={k} className={tr}>
                    <td className={td}>{k}</td>
                    <td className={td}>{on ? <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-verified" aria-hidden="true" />{v}</span> : v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>

      <Panel title={m.matching.topTitle} action={<Link href={`/${lang}/app/matching`} className={quietLink}>{m.matching.viewAll}</Link>}>
        {topPairs.length === 0 ? <p className={empty}>{matching.withCriteria === 0 ? m.matching.noInvestors : m.matching.none}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className={`${th} w-16 text-right`}>{m.matching.score}</th><th className={th}>{m.matching.investor}</th><th className={th}>{m.documents.cols.asset}</th><th className={`${th} hidden md:table-cell`}>{cols.reason}</th></tr></thead>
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
