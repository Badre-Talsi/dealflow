import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader, td, th, tr } from "@/components/app/PageHeader";
import { DocumentUploader } from "@/components/app/DocumentUploader";
import { fileSize as fmtSize } from "@/lib/format";
import { DeleteDocument } from "@/components/app/DeleteDocument";
import { deleteDocument } from "./actions";

type Doc = { id: string; name: string; size_bytes: number; created_at: string; sha256: string | null; asset_id: string | null; assets: { reference: string; name: string } | null };

async function Documents({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang).documents;
  const { supabase, org, isAdmin } = await requireOrg(lang);
  const [{ data: docs }, { data: assets }] = await Promise.all([
    supabase.from("documents").select("id, name, size_bytes, created_at, sha256, asset_id, assets(reference, name)").eq("org_id", org.id).order("created_at", { ascending: false }).limit(300),
    supabase.from("assets").select("id, reference, name").eq("org_id", org.id).order("reference").limit(500),
  ]);
  const rows = (docs ?? []) as unknown as Doc[];
  const date = new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const canWrite = org.role !== "viewer";

  return (
    <>
      {canWrite ? (
        <DocumentUploader lang={lang} orgId={org.id} t={t} assets={(assets ?? []).map((a) => ({ id: a.id, label: `${a.reference} · ${a.name}` }))} />
      ) : (
        <Card className="px-3 py-2.5 text-muted">{t.readOnly}</Card>
      )}
      <div className="mt-4">
        {rows.length === 0 ? (
          <Card className="p-8 text-center text-muted">{t.empty}</Card>
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead><tr>
                <th className={th}>{t.cols.name}</th><th className={th}>{t.cols.asset}</th>
                <th className={`${th} text-right`}>{t.cols.size}</th><th className={th}>{t.cols.date}</th><th className={th}><span className="sr-only">—</span></th>
              </tr></thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} className={`${tr} hover:bg-mist`} data-testid="doc-row">
                    <td className={td}>
                      <a href={`/${lang}/app/documents/${d.id}/open`} target="_blank" rel="noopener" title={d.name} className="block max-w-[360px] truncate font-medium hover:underline">{d.name}</a>
                      {d.sha256 && <div className="text-[12px] text-muted" title={`${t.integrity}: ${d.sha256}`}>SHA-256 {d.sha256.slice(0, 12)}…</div>}
                    </td>
                    <td className={td}>{d.assets ? <Link href={`/${lang}/app/assets/${d.asset_id}`} className="hover:underline"><span className="text-muted">{d.assets.reference}</span> {d.assets.name}</Link> : <span className="text-muted">—</span>}</td>
                    <td className={`${td} text-right tabular-nums text-muted`}>{fmtSize(d.size_bytes)}</td>
                    <td className={`${td} text-muted`}>{date.format(new Date(d.created_at))}</td>
                    <td className={`${td} whitespace-nowrap text-right`}>
                      <a href={`/${lang}/app/documents/${d.id}/open`} target="_blank" rel="noopener" className="mr-4 text-[12px] font-medium hover:underline">{t.open} ↗</a>
                      {isAdmin && <DeleteDocument id={d.id} label={t.del} confirm={t.confirmDel} action={deleteDocument.bind(null, lang)} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/documents">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang).documents;
  return (
    <div>
      <PageHeader title={t.title} sub={t.sub} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}><Documents lang={lang} /></Suspense>
    </div>
  );
}
