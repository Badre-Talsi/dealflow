import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Card, Panel, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/app/PageHeader";
import { DocumentUploader } from "@/components/app/DocumentUploader";
import { DocumentItem } from "@/components/app/DocumentItem";
import { DeleteDocument } from "@/components/app/DeleteDocument";
import { deleteDocument } from "./actions";

type Doc = { id: string; name: string; size_bytes: number; created_at: string; sha256: string | null; uploaded_by: string | null; asset_id: string | null; assets: { reference: string; name: string } | null };

async function Documents({ lang }: { lang: Locale }) {
  const t = getModuleDictionary(lang).documents;
  const { supabase, org, isAdmin } = await requireOrg(lang);
  const [{ data: docs }, { data: assets }] = await Promise.all([
    supabase.from("documents").select("id, name, size_bytes, created_at, sha256, uploaded_by, asset_id, assets(reference, name)").eq("org_id", org.id).order("created_at", { ascending: false }).limit(300),
    supabase.from("assets").select("id, reference, name").eq("org_id", org.id).order("reference").limit(500),
  ]);
  const rows = (docs ?? []) as unknown as Doc[];
  // Profiles are only readable while the person shares an organisation with the reader.
  const people = [...new Set(rows.map((d) => d.uploaded_by).filter((x): x is string => Boolean(x)))];
  const { data: profiles } = people.length ? await supabase.from("profiles").select("id, full_name, email").in("id", people) : { data: [] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id as string, (p.full_name || p.email) as string | null]));
  const author = (id: string | null) => {
    if (!id) return null;
    const name = nameOf.get(id);
    return name ? { name } : ("gone" as const);
  };

  return (
    <div className="grid gap-3">
      {org.role !== "viewer" ? (
        <DocumentUploader lang={lang} orgId={org.id} t={t} assets={(assets ?? []).map((a) => ({ id: a.id, label: `${a.reference} · ${a.name}` }))} />
      ) : (
        <Card className="px-3 py-2.5 text-muted">{t.readOnly}</Card>
      )}
      {rows.length === 0 ? (
        <Card className="p-8 text-center text-muted">{t.empty}</Card>
      ) : (
        <ul className="grid gap-3">
          {rows.map((d) => (
            <DocumentItem key={d.id} lang={lang} t={t}
              doc={{ id: d.id, name: d.name, size: d.size_bytes, createdAt: d.created_at, sha256: d.sha256, author: author(d.uploaded_by), asset: d.assets && d.asset_id ? { id: d.asset_id, ...d.assets } : null }}
              remove={isAdmin && <DeleteDocument id={d.id} label={t.del} confirm={t.confirmDel} action={deleteDocument.bind(null, lang)} />} />
          ))}
        </ul>
      )}
      <Panel title={t.limitsTitle}>
        <ul className="grid list-disc gap-1 py-2.5 pl-7 pr-3">{t.limits.map((x) => <li key={x}>{x}</li>)}</ul>
      </Panel>
    </div>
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
