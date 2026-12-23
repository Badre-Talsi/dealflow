import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { loadShareSheet } from "@/lib/share-sheet";
import { Card, Figures, Panel, Skeleton } from "@/components/ui/primitives";
import { ViewTabs } from "@/components/app/ViewSwitch";

/** The tab title never carries the asset's name: it stays in the browser history. */
export async function generateMetadata({ params }: PageProps<"/[lang]/app/assets/[id]/share">): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${getModuleDictionary(hasLocale(lang) ? lang : "es").share.tab} · Lacrion`, robots: { index: false, follow: false } };
}

async function Sheet({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang), s = t.share;
  const sheet = await loadShareSheet(lang, id);
  if (!sheet) return <Card className="p-8 text-center text-muted">{s.notFound}</Card>;
  const kv = (k: string, v: string) => <div><dt className="text-[12px] text-muted">{k}</dt><dd>{v || "—"}</dd></div>;
  return (
    <div data-testid="share-sheet">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ViewTabs internal={s.internal} shareable={s.shareable} current="share" href={`/${lang}/app/assets/${id}`} />
        <p className="text-[12px] text-muted">{s.preview}</p>
      </div>
      <h1>{sheet.title}</h1>
      <div className="mt-4 grid gap-4">
        {sheet.figures.length > 0 && <Figures items={sheet.figures.map((f) => ({ label: s.f[f.key], value: f.value }))} />}
        <Panel title={s.profile}>
          <dl className="grid gap-x-4 gap-y-2.5 p-3 sm:grid-cols-3">
            {kv(s.type, sheet.category)}{kv(s.area, sheet.place)}{kv(s.strategy, sheet.strategies.join(", "))}
          </dl>
        </Panel>
        <p className="text-[12px] text-muted">{s.note}</p>
      </div>
    </div>
  );
}

export default function Page({ params }: PageProps<"/[lang]/app/assets/[id]/share">) {
  return <Suspense fallback={<Skeleton className="h-72 w-full" />}><Sheet params={params} /></Suspense>;
}
