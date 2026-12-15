import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import { daysUntil, requireOrg } from "@/lib/session";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { PdfIcon } from "@/components/app/PageHeader";
import { loadMatching } from "@/lib/match-data";
import { ScoreRing } from "@/components/app/MatchRow";
import { explain } from "@/lib/match-explain";
import { Tilt } from "@/components/marketing/Tilt";
import { DemoDataCard } from "@/components/app/DemoDataCard";
import { clearDemoData, loadDemoData } from "./demo-actions";

const KPI_ICON: Record<string, string> = {
  assets: "M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 9h2M14 9h2M8 13h2M14 13h2",
  mandates: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4",
  investors: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6",
  pipeline: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v6h-4z",
};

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
  const kpis: [string, string | number, string][] = [
    [m.dashboard.kpis.assets, assets.count ?? 0, "assets"],
    [m.dashboard.kpis.mandates, (alerts ?? []).filter((a) => a.alert !== "expired").length, "mandates"],
    [m.dashboard.kpis.expiring, attention.length, "mandates"],
    [m.dashboard.kpis.investors, investors.count ?? 0, "investors"],
    [m.dashboard.kpis.deals, openDeals.length, "pipeline"],
    [m.dashboard.kpis.pipeline, money(openDeals.reduce((n, d) => n + Number(d.deal_value ?? 0), 0), lang), "pipeline"],
  ];
  const byStage = (stages ?? []).map((st) => {
    const ds = openDeals.filter((d) => d.stage_id === st.id);
    const name = (st.name as Record<string, string>)?.[lang] ?? (st.name as Record<string, string>)?.en ?? "—";
    return { id: st.id, name, n: ds.length, value: ds.reduce((x, d) => x + Number(d.deal_value ?? 0), 0) };
  }).filter((x) => x.n > 0);
  const maxV = Math.max(1, ...byStage.map((x) => x.value));
  const compact = new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-GB", { notation: "compact", maximumFractionDigits: 1, style: "currency", currency: "EUR" });
  const sec = m.dashboard.security;
  const securityRows: [string, string][] = [
    [sec.members, String(members.count ?? "—")],
    [sec.isolation, sec.isolationOn],
    [sec.region, sec.regionValue],
    [sec.transport, sec.transportValue],
  ];
  const daysLeft = org.trial_ends_at ? daysUntil(org.trial_ends_at) : null;
  const firstName = me?.full_name?.split(" ")[0];

  return (
    <div>
      <section className="relative isolate overflow-hidden rounded-2xl bg-ink-950 text-paper">
        <div className="auth-glow pointer-events-none absolute inset-0 -z-10" />
        <div className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-50" />
        <div className="flex flex-col gap-2 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-brass">
              <span className="inline-block h-[2px] w-5 bg-brass" />{m.dashboard.vaultEyebrow}
            </div>
            <h1 className="font-display text-[36px] leading-tight sm:text-[42px]">{t.dashboard.welcome}{firstName ? `, ${firstName}` : ""}</h1>
            <p className="mt-1 text-[14px] text-muted-dark">{org.name}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-[12px]">
              <span className="rounded-full border border-line-dark bg-ink-900/70 px-3 py-1">{t.dashboard.plan}: {org.plan ? org.plan.charAt(0).toUpperCase() + org.plan.slice(1) : "—"}</span>
              <span className="rounded-full border border-line-dark bg-ink-900/70 px-3 py-1">{t.dashboard.role}: {t.team.roles[org.role]}</span>
              {org.subscription_status === "trialing" && daysLeft !== null && <span className="rounded-full border border-brass/50 bg-brass/15 px-3 py-1 text-brass-soft">{t.dashboard.trial(daysLeft)}</span>}
            </div>
          </div>
          <div className="seal3d -my-6 hidden shrink-0 sm:block" aria-hidden="true">
            <div className="seal-tilt"><i className="seal-base" /><i className="seal-l1" /><i className="seal-l2" /><i className="seal-l3" /></div>
            <span className="seal-beam" />
            <span className="seal-tag left-0 top-6">RLS</span>
            <span className="seal-tag bottom-5 left-2">{sec.regionValue}</span>
            <span className="seal-tag right-0 top-[44%]">HTTPS</span>
          </div>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value, href]) => (
          <Tilt key={label} max={5} className="rounded-xl">
            <Link href={`/${lang}/app/${href}`} className="block h-full rounded-xl border border-line bg-white p-4 transition hover:border-brass/60">
              <div className="kpi3d">
                <span className="keycap mb-3"><svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={KPI_ICON[href]} /></svg></span>
                <div className="min-h-[28px] text-[11px] uppercase leading-tight tracking-[0.06em] text-muted">{label}</div>
                <div className="kpi-num mt-2 text-[28px] font-medium leading-none tracking-tight tabular-nums">{value}</div>
              </div>
            </Link>
          </Tilt>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium">{m.dashboard.pipelineTitle}</h2>
            <Link href={`/${lang}/app/pipeline`} className="text-[12.5px] text-muted underline hover:text-ink-900">{m.dashboard.pipelineCta}</Link>
          </div>
          {byStage.length === 0 ? <p className="mt-3 text-[13.5px] text-muted">{m.dashboard.pipelineEmpty}</p> : (
            <>
              <div className="cols3d mt-4" aria-hidden="true">
                {byStage.map((x, i) => (
                  <div key={x.id} className="col3d" style={{ "--h": `${Math.max(8, (x.value / maxV) * 100)}%`, "--d": `${i * 0.08}s` } as CSSProperties} title={x.name}>
                    <b /><span>{compact.format(x.value)}</span>
                  </div>
                ))}
              </div>
              <ul className="mt-5 grid gap-x-6 gap-y-1.5 border-t border-line pt-4 sm:grid-cols-2">
                {byStage.map((x) => (
                  <li key={x.id} className="flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span className="truncate">{x.name}</span>
                    <span className="shrink-0 font-mono text-[11.5px] text-muted">{x.n} · {money(x.value, lang)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
        <Card className="flex flex-col p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium">{m.documents.recent} <span className="ml-1 font-mono text-[12px] text-muted">{docCount.count ?? 0}</span></h2>
            <Link href={`/${lang}/app/documents`} className="text-[12.5px] text-muted underline hover:text-ink-900">{m.documents.viewAll}</Link>
          </div>
          {(recentDocs ?? []).length === 0 ? <p className="mt-3 text-[13.5px] text-muted">{m.documents.empty}</p> : (
            <div className="doc-fan mt-4 grid gap-2">
              {(recentDocs ?? []).map((d, i) => (
                <a key={d.id} href={`/${lang}/app/documents/${d.id}/open`} target="_blank" rel="noopener" style={{ "--i": i } as CSSProperties}>
                  <PdfIcon />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{d.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-muted">{new Date(d.created_at).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { day: "2-digit", month: "short" })}</span>
                </a>
              ))}
            </div>
          )}
          {org.role !== "viewer" && <Link href={`/${lang}/app/documents`} className="mt-5 inline-flex items-center justify-center gap-2 rounded-md border border-dashed border-brass/70 bg-brass-soft/30 px-3 py-2.5 text-[13px] font-medium text-ink-900 transition hover:bg-brass-soft/60">↑ {m.documents.uploadCta}</Link>}
        </Card>
      </div>

      <Card className="mt-5 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-medium">{m.matching.topTitle}</h2>
          <Link href={`/${lang}/app/matching`} className="text-[12.5px] text-muted underline hover:text-ink-900">{m.matching.viewAll}</Link>
        </div>
        {topPairs.length === 0 ? <p className="mt-3 text-[13.5px] text-muted">{matching.withCriteria === 0 ? m.matching.noInvestors : m.matching.none}</p> : (
          <ul className="mt-2 divide-y divide-line">
            {topPairs.map((p) => {
              const first = p.reasons.find((r) => r.key === "ticket") ?? p.reasons.find((r) => r.ok);
              return (
                <li key={p.asset.id + p.investor_id} className="flex items-center gap-4 py-3">
                  <ScoreRing score={p.score} size={40} />
                  <div className="min-w-0 flex-1 text-[13.5px]">
                    <Link href={`/${lang}/app/investors/${p.investor_id}`} className="font-medium hover:underline">{p.investor.name}</Link>
                    <span className="text-muted"> ↔ </span>
                    <Link href={`/${lang}/app/assets/${p.asset.id}`} className="hover:underline">{p.asset.name}</Link>
                    {first && <div className="truncate text-[12.5px] text-muted">{explain(first, lang, m.categories, m.strategies)}</div>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-medium">
            <svg viewBox="0 0 16 16" className="h-4 w-4 text-verified" aria-hidden="true"><path d="M8 1.5 2.5 3.6v4.1c0 3.3 2.3 5.9 5.5 6.8 3.2-.9 5.5-3.5 5.5-6.8V3.6z" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="m5.6 8.1 1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
            {m.dashboard.securityTitle}
          </h2>
          <dl className="mt-4 divide-y divide-line text-[13px]">
            {securityRows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">{k}</dt>
                <dd className="flex items-center gap-2 font-medium"><span className="h-1.5 w-1.5 rounded-full bg-verified" />{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-6">
        <h2 className="text-[15px] font-medium">{m.dashboard.alertsTitle}</h2>
        {attention.length === 0 ? <p className="mt-2 text-[13.5px] text-muted">{m.dashboard.noAlerts}</p> : (
          <ul className="mt-3 divide-y divide-line">
            {attention.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                <Link href={`/${lang}/app/assets/${a.asset_id}`} className="font-mono text-[12px] hover:underline">{a.reference}</Link>
                <Badge tone="warning">{m.alerts[a.alert]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
      </div>

      {isAdmin && <DemoDataCard t={m.dashboard.demo} load={loadDemoData.bind(null, lang)} clear={clearDemoData.bind(null, lang)} />}

      <Card className="mt-5">
        <div className="border-b border-line px-6 py-4 text-[13px] font-medium uppercase tracking-[0.08em] text-muted">{t.dashboard.nextTitle}</div>
        <ol>
          {t.dashboard.steps.map((s, i) => (
            <li key={s.t} className="flex items-center gap-4 border-b border-line px-6 py-4 last:border-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[12px] text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-medium">{s.t}</div>
                <div className="text-[13px] text-muted">{s.d}</div>
              </div>
              {s.ready && s.href ? (
                <Link href={`/${lang}/app/${s.href}`} className="rounded-md bg-ink-900 px-3 py-1.5 text-[13px] font-medium text-paper hover:bg-ink-700">→</Link>
              ) : (
                <span className="text-[12px] text-muted">{t.dashboard.soon}</span>
              )}
            </li>
          ))}
        </ol>
      </Card>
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
