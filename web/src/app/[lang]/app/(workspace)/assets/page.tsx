import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { money } from "@/lib/format";
import { CATEGORIES, ASSET_STATUS } from "@/lib/forms";
import { Badge, Card, Input, Select, Skeleton } from "@/components/ui/primitives";
import { PageHeader, primaryLink, td, th } from "@/components/app/PageHeader";

type Row = { id: string; reference: string; name: string; category: string; city: string | null; country_code: string; asking_price: number | null; currency: string; status: string };

async function AssetList({ lang, searchParams }: { lang: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getModuleDictionary(lang);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const category = typeof sp.category === "string" && (CATEGORIES as readonly string[]).includes(sp.category) ? sp.category : "";
  const status = typeof sp.status === "string" && (ASSET_STATUS as readonly string[]).includes(sp.status) ? sp.status : "";
  const { supabase, org } = await requireOrg(lang);

  let query = supabase.from("assets").select("id, reference, name, category, city, country_code, asking_price, currency, status").eq("org_id", org.id).order("created_at", { ascending: false }).limit(200);
  if (category) query = query.eq("category", category);
  if (status) query = query.eq("status", status);
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`name.ilike.%${safe}%,reference.ilike.%${safe}%,city.ilike.%${safe}%`);
  }
  const { data } = await query;
  const rows = (data ?? []) as Row[];
  const filtered = Boolean(q || category || status);

  return (
    <>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder={t.common.search} className="max-w-[260px]" />
        <Select name="category" defaultValue={category} className="max-w-[200px]">
          <option value="">{t.assets.f.category}: {t.common.all}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
        </Select>
        <Select name="status" defaultValue={status} className="max-w-[200px]">
          <option value="">{t.assets.f.status}: {t.common.all}</option>
          {ASSET_STATUS.map((s) => <option key={s} value={s}>{t.assetStatus[s]}</option>)}
        </Select>
        <button className="rounded-md border border-line bg-white px-3 text-[13px] hover:border-ink-600">{t.common.filter}</button>
      </form>
      {rows.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-[14px] text-muted">{filtered ? "0" : t.assets.empty}</p>
          {!filtered && <Link href={`/${lang}/app/assets/new`} className={`${primaryLink} mt-4`}>{t.assets.emptyCta}</Link>}
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line"><tr>
              <th className={th}>{t.assets.cols.ref}</th><th className={th}>{t.assets.cols.asset}</th><th className={th}>{t.assets.cols.location}</th>
              <th className={`${th} text-right`}>{t.assets.cols.price}</th><th className={th}>{t.assets.cols.status}</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0 hover:bg-mist/50">
                  <td className={`${td} font-mono text-[12px] text-muted`}>{r.reference}</td>
                  <td className={td}><Link href={`/${lang}/app/assets/${r.id}`} className="font-medium hover:underline">{r.name}</Link><div className="text-[12px] text-muted">{t.categories[r.category]}</div></td>
                  <td className={td}>{[r.city, r.country_code].filter(Boolean).join(", ")}</td>
                  <td className={`${td} text-right tabular-nums`}>{money(r.asking_price, lang, r.currency)}</td>
                  <td className={td}><Badge tone={r.status === "active" ? "verified" : r.status === "under_offer" ? "brass" : "neutral"}>{t.assetStatus[r.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/app/assets">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang);
  return (
    <div>
      <PageHeader title={t.assets.title} sub={t.assets.sub} action={<Link href={`/${lang}/app/assets/new`} className={primaryLink}>+ {t.assets.newTitle}</Link>} />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}><AssetList lang={lang} searchParams={searchParams} /></Suspense>
    </div>
  );
}
