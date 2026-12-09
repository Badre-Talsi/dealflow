import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { daysUntil, requireOrg } from "@/lib/session";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";

async function Dashboard({ lang }: { lang: Locale }) {
  const t = getAppDictionary(lang);
  const { org, supabase, userId } = await requireOrg(lang);
  const { data: me } = await supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle();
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

      <Card className="mt-8">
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
