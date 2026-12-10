import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import { daysUntil, requireOrg } from "@/lib/session";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";

async function Dashboard({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, supabase, userId } = await requireOrg(lang);
  const m = getModuleDictionary(lang);
  const count = { count: "exact" as const, head: true };
  const [{ data: me }, assets, investors, { data: alerts }, { data: stages }, { data: deals }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase.from("assets").select("id", count).eq("org_id", org.id).eq("status", "active"),
    supabase.from("investors").select("id", count).eq("org_id", org.id),
    supabase.from("mandate_alerts").select("id, reference, end_date, alert, asset_id").eq("org_id", org.id),
    supabase.from("deal_stages").select("id").eq("org_id", org.id).eq("kind", "open"),
    supabase.from("deals").select("stage_id, deal_value").eq("org_id", org.id),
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
  const daysLeft = org.trial_ends_at ? daysUntil(org.trial_ends_at) : null;
  const firstName = me?.full_name?.split(" ")[0];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[36px] leading-tight">{t.dashboard.welcome}{firstName ? `, ${firstName}` : ""}</h1>
          <p className="mt-1 text-[14px] text-muted">{org.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>{t.dashboard.plan}: {org.plan ? org.plan.charAt(0).toUpperCase() + org.plan.slice(1) : "—"}</Badge>
          <Badge>{t.dashboard.role}: {t.team.roles[org.role]}</Badge>
          {org.subscription_status === "trialing" && daysLeft !== null && <Badge tone="brass">{t.dashboard.trial(daysLeft)}</Badge>}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value, href]) => (
          <Link key={label} href={`/${lang}/app/${href}`} className="rounded-lg border border-line bg-white p-4 transition hover:border-ink-600">
            <div className="text-[11px] uppercase leading-tight tracking-[0.06em] text-muted">{label}</div>
            <div className="mt-2 text-[24px] font-medium leading-none tracking-tight tabular-nums">{value}</div>
          </Link>
        ))}
      </div>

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
