import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import { daysUntil, requireOrg } from "@/lib/session";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { VaultStage } from "@/components/app/VaultStage";
import { Tilt } from "@/components/marketing/Tilt";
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
  const maxN = Math.max(1, ...byStage.map((x) => x.n));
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
          <VaultStage className="pointer-events-none -my-4 hidden h-[230px] w-[300px] shrink-0 sm:block" />
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value, href]) => (
          <Tilt key={label} max={5} className="rounded-xl">
            <Link href={`/${lang}/app/${href}`} className="block h-full rounded-xl border border-line bg-white p-4 transition hover:border-brass/60">
              <span className="mb-3 block h-[2px] w-6 bg-brass" />
              <div className="min-h-[28px] text-[11px] uppercase leading-tight tracking-[0.06em] text-muted">{label}</div>
              <div className="mt-2 text-[28px] font-medium leading-none tracking-tight tabular-nums">{value}</div>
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
            <ul className="mt-4 space-y-3">
              {byStage.map((x) => (
                <li key={x.id}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="truncate">{x.name}</span>
                    <span className="shrink-0 font-mono text-[12px] text-muted">{x.n} · {money(x.value, lang)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-gradient-to-r from-ink-700 to-brass" style={{ width: `${(x.n / maxN) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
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
      </div>

      {isAdmin && <DemoDataCard t={m.dashboard.demo} load={loadDemoData.bind(null, lang)} clear={clearDemoData.bind(null, lang)} />}

      <Card className="mt-5 p-6">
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
