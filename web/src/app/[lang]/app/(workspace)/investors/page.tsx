import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { day } from "@/lib/format";
import { Badge, Card, Input, Skeleton } from "@/components/ui/primitives";
import { PageHeader, primaryLink, td, th } from "@/components/app/PageHeader";

async function List({ lang, searchParams }: { lang: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getModuleDictionary(lang);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const { supabase, org } = await requireOrg(lang);
  let query = supabase.from("investors").select("id, name, company, investor_type, country_code, relationship_status, next_follow_up_at").eq("org_id", org.id).order("name").limit(300);
  if (q) { const s = q.replace(/[%,()]/g, " "); query = query.or(`name.ilike.%${s}%,company.ilike.%${s}%`); }
  const { data } = await query;
  const rows = data ?? [];
  return (
    <>
      <form className="mb-4 flex gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder={t.common.search} className="max-w-[300px]" />
        <button className="rounded-md border border-line bg-white px-3 text-[13px] hover:border-ink-600">{t.common.filter}</button>
      </form>
      {rows.length === 0 ? (
        <Card className="p-10 text-center"><p className="text-[14px] text-muted">{q ? "0" : t.investors.empty}</p>
          {!q && <Link href={`/${lang}/app/investors/new`} className={`${primaryLink} mt-4`}>{t.investors.newTitle}</Link>}</Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line"><tr>{Object.values(t.investors.cols).map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0 hover:bg-mist/50">
                  <td className={td}><Link href={`/${lang}/app/investors/${r.id}`} className="font-medium hover:underline">{r.name}</Link>{r.company && <div className="text-[12px] text-muted">{r.company}</div>}</td>
                  <td className={td}>{t.investorType[r.investor_type ?? "other"] ?? r.investor_type}</td>
                  <td className={td}>{r.country_code ?? "—"}</td>
                  <td className={td}><Badge tone={r.relationship_status === "active" || r.relationship_status === "engaged" ? "verified" : r.relationship_status === "do_not_contact" ? "warning" : "neutral"}>{t.relationship[r.relationship_status]}</Badge></td>
                  <td className={`${td} tabular-nums`}>{day(r.next_follow_up_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/app/investors">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div>
      <PageHeader title={t.investors.title} sub={t.investors.sub} action={<div className="flex flex-wrap gap-2"><Link href={`/${lang}/app/investors/import`} className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-3.5 py-2 text-[13.5px] font-medium transition hover:border-ink-600">↑ {t.importer.cta}</Link><Link href={`/${lang}/app/investors/new`} className={primaryLink}>+ {t.investors.newTitle}</Link></div>} />
      <Suspense fallback={<Skeleton className="h-72 w-full" />}><List lang={lang} searchParams={searchParams} /></Suspense>
    </div>
  );
}
