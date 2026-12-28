import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { requireOrg } from "@/lib/session";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader, td, th, tr } from "@/components/app/PageHeader";

async function List({ lang }: { lang: Locale }) {
  const s = getModuleDictionary(lang).share, l = s.list;
  const { supabase, org } = await requireOrg(lang);
  const [{ data: assets }, { data: sheets, error }] = await Promise.all([
    supabase.from("assets").select("id, name, status").eq("org_id", org.id).not("status", "in", "(sold,withdrawn)").order("name").limit(500),
    supabase.from("blind_sheets").select("asset_id, code, status").eq("org_id", org.id),
  ]);
  if (error) return <Card className="p-8 text-center text-muted">{s.pending}</Card>;
  if (!assets?.length) return <Card className="p-8 text-center text-muted">{l.empty}</Card>;
  const of = new Map((sheets ?? []).map((x) => [x.asset_id, x]));
  return (
    <Card className="overflow-x-auto">
      <table className="w-full">
        <thead><tr><th className={th}>{l.asset}</th><th className={th}>{l.state}</th><th className={`${th} max-sm:hidden`}>{l.code}</th><th className={th}><span className="sr-only">{l.open}</span></th></tr></thead>
        <tbody>
          {assets.map((a) => {
            const x = of.get(a.id);
            return (
              <tr key={a.id} className={tr}>
                <td className={td}><Link href={`/${lang}/app/assets/${a.id}`} className="font-medium hover:underline">{a.name}</Link></td>
                <td className={td}>{x ? <Badge tone={x.status === "approved" ? "verified" : "warning"}>{s.short[x.status as "draft" | "approved"]}</Badge> : <Badge>{l.none}</Badge>}</td>
                <td className={`${td} tabular-nums text-muted max-sm:hidden`}>{x?.code ?? "—"}</td>
                {/* A plain link: the sheet opens on its own, without anything from this page. */}
                <td className={`${td} text-right`}><a href={`/${lang}/app/assets/${a.id}/share`} className="font-medium underline underline-offset-3">{x || org.role === "viewer" ? l.open : l.prepare}<span className="sr-only">: {a.name}</span></a></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/app/blind">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const l = getModuleDictionary(lang).share.list;
  return <div><PageHeader title={l.title} sub={l.sub} /><Suspense fallback={<Skeleton className="h-72 w-full" />}><List lang={lang} /></Suspense></div>;
}
