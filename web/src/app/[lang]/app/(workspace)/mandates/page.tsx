import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { day } from "@/lib/format";
import { Alert, Badge, Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader, primaryLink, td, th } from "@/components/app/PageHeader";
import { markMandateReviewed } from "../module-actions";

const order: Record<string, number> = { expired: 0, expiring_30d: 1, expiring_60d: 2, no_end_date: 3, ok: 4 };

async function List({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang);
  const { supabase, org, isAdmin } = await requireOrg(lang);
  const [{ data: alerts }, { data: mandates }] = await Promise.all([
    supabase.from("mandate_alerts").select("id, alert").eq("org_id", org.id),
    supabase.from("mandates").select("id, reference, client_name, mandate_type, end_date, verification, asset:assets(id, name)").eq("org_id", org.id).limit(300),
  ]);
  const alertOf = new Map((alerts ?? []).map((x) => [x.id, x.alert as string]));
  const rows = (mandates ?? []).map((m) => ({ ...m, alert: alertOf.get(m.id) ?? "ok", asset: (Array.isArray(m.asset) ? m.asset[0] : m.asset) as { id: string; name: string } | null }))
    .sort((x, y) => order[x.alert] - order[y.alert]);
  if (rows.length === 0) return <Card className="p-10 text-center text-[14px] text-muted">{t.mandates.empty}</Card>;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[760px]">
        <thead className="border-b border-line"><tr>
          {[t.mandates.cols.ref, t.mandates.cols.asset, t.mandates.cols.client, t.mandates.cols.type, t.mandates.cols.end, t.mandates.cols.alert, t.mandates.cols.verification].map((h) => <th key={h} className={th}>{h}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} className="border-b border-line last:border-0">
              <td className={`${td} font-mono text-[12px]`}>{m.reference}</td>
              <td className={td}>{m.asset ? <Link href={`/${lang}/app/assets/${m.asset.id}`} className="font-medium hover:underline">{m.asset.name}</Link> : "—"}</td>
              <td className={td}>{m.client_name}</td>
              <td className={td}>{t.mandateType[m.mandate_type]}</td>
              <td className={`${td} tabular-nums`}>{day(m.end_date, lang)}</td>
              <td className={td}><Badge tone={m.alert === "ok" ? "verified" : m.alert === "no_end_date" ? "neutral" : "warning"}>{t.alerts[m.alert]}</Badge></td>
              <td className={td}>
                <Badge tone={m.verification === "unverified" ? "neutral" : "brass"}>{t.verification[m.verification]}</Badge>
                {isAdmin && m.verification === "unverified" && (
                  <form action={markMandateReviewed} className="mt-1"><input type="hidden" name="id" value={m.id} />
                    <button className="text-[12px] text-muted underline hover:text-ink-900">{t.mandates.markReviewed}</button></form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/mandates">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div>
      <PageHeader title={t.mandates.title} sub={t.mandates.sub} action={<Link href={`/${lang}/app/mandates/new`} className={primaryLink}>+ {t.mandates.newTitle}</Link>} />
      <div className="mb-4"><Alert tone="info">{t.mandates.disclaimer}</Alert></div>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}><List lang={lang} /></Suspense>
    </div>
  );
}
