import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import { loadMatching } from "@/lib/match-data";
import { Badge, buttonClass, Card, Figures, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/app/PageHeader";
import { MatchRow } from "@/components/app/MatchRow";
import { MapView } from "./MapView";

async function Matching({ lang, searchParams }: { lang: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getModuleDictionary(lang);
  const mt = t.matching;
  const q = await searchParams;
  const view = q.view === "investor" || q.view === "map" ? q.view : "asset";
  const d = await loadMatching(lang);
  const cats = t.categories;
  const srcBadge = (s: string) => <Badge>{t.criteriaSource[s]}</Badge>;
  const stats = ([[mt.stats.assets, d.assets.length], [mt.stats.withCriteria, d.withCriteria], [mt.stats.pairs, d.pairs.length], [mt.stats.near, d.nearPairs.length]] as [string, number][]).map(([label, value]) => ({ label, value }));
  const tab = (v: string, label: string) => (
    <Link href={`/${lang}/app/matching${v === "asset" ? "" : `?view=${v}`}`} aria-current={view === v ? "page" : undefined}
      className={buttonClass(view === v ? "primary" : "secondary")}>{label}</Link>
  );

  // Group pairs by investor for the investor view.
  const byInvestor = new Map<string, typeof d.pairs>();
  for (const p of d.pairs) byInvestor.set(p.investor_id, [...(byInvestor.get(p.investor_id) ?? []), p]);
  const investorsSorted = [...byInvestor.values()].map((ps) => ps.sort((a, b) => b.score - a.score)).sort((a, b) => b[0].score - a[0].score || b.length - a.length);

  return (
    <>
      <Figures items={stats} />
      {d.withoutCriteria > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md border border-line bg-white px-3 py-2">
          <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />{mt.missing(d.withoutCriteria)}</span>
          <span className="flex gap-4"><Link href={`/${lang}/app/investors/import`} className="font-medium hover:underline">{t.importer.cta}</Link><Link href={`/${lang}/app/investors`} className="font-medium hover:underline">{mt.missingCta}</Link></span>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex gap-1">{tab("asset", mt.byAsset)}{tab("investor", mt.byInvestor)}{tab("map", mt.map.tab)}</div>
        <p className="text-[12px] text-muted">{mt.disclaimer}{d.blocked > 0 ? ` ${mt.doNotContact}` : ""}</p>
      </div>

      {d.assets.length === 0 ? <Card className="mt-4 p-8 text-center text-muted">{mt.noAssets}</Card>
        : d.withCriteria === 0 ? <Card className="mt-4 p-8 text-center text-muted">{mt.noInvestors}</Card>
        : view === "map" ? <MapView lang={lang} data={d} assetId={typeof q.asset === "string" ? q.asset : undefined} />
        : view === "asset" ? (
          <div className="mt-4 grid gap-3">
            {d.byAsset.map(({ asset: a, good, near }) => (
              <Card key={a.id}>
                <div className="flex min-h-[38px] flex-wrap items-baseline justify-between gap-x-4 border-b border-line px-3 py-2">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <Link href={`/${lang}/app/assets/${a.id}`} className="text-[13px] font-semibold hover:underline">{a.name}</Link>
                    <div className="text-[12px] text-muted">{a.reference} · {cats[a.category]} · {[a.region ?? a.city, a.country_code].filter(Boolean).join(", ")} · {money(a.asking_price, lang)}</div>
                  </div>
                  <span className="text-[12px] text-muted">{mt.found(good.length)}</span>
                </div>
                {good.length === 0 ? <p className="px-3 py-2 text-muted">{mt.none}</p> : (
                  <ul className="divide-y divide-line">
                    {good.slice(0, 6).map((p) => (
                      <MatchRow key={p.investor_id} score={p.score} title={p.investor.name} sub={p.investor.company} href={`/${lang}/app/investors/${p.investor_id}`}
                        badges={<><Badge>{t.relationship[p.investor.relationship_status]}</Badge>{srcBadge(p.source)}</>} reasons={p.reasons} lang={lang} cats={cats} strat={t.strategies} />
                    ))}
                  </ul>
                )}
                {near.length > 0 && (
                  <details className="border-t border-line">
                    <summary className="cursor-pointer py-1.5 pl-[38px] pr-3 text-[12px] text-muted hover:text-ink-900">{mt.nearTitle} · {near.length}</summary>
                    <ul className="divide-y divide-line border-t border-line">
                      {near.slice(0, 5).map((p) => (
                        <MatchRow key={p.investor_id} score={p.score} title={p.investor.name} sub={p.investor.company} href={`/${lang}/app/investors/${p.investor_id}`}
                          badges={srcBadge(p.source)} reasons={p.reasons} lang={lang} cats={cats} strat={t.strategies} />
                      ))}
                    </ul>
                  </details>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {investorsSorted.length === 0 && <Card className="p-8 text-center text-muted">{mt.none}</Card>}
            {investorsSorted.map((ps) => {
              const inv = ps[0].investor;
              return (
                <Card key={inv.id}>
                  <div className="flex min-h-[38px] flex-wrap items-baseline justify-between gap-x-4 border-b border-line px-3 py-2">
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <Link href={`/${lang}/app/investors/${inv.id}`} className="text-[13px] font-semibold hover:underline">{inv.name}</Link>
                      <div className="text-[12px] text-muted">{[inv.company, t.investorType[inv.investor_type ?? "other"], t.relationship[inv.relationship_status]].filter(Boolean).join(" · ")}</div>
                    </div>
                    <span className="text-[12px] text-muted">{mt.found(ps.length)}</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {ps.slice(0, 6).map((p) => (
                      <MatchRow key={p.asset.id} score={p.score} title={p.asset.name} sub={`${p.asset.reference} · ${money(p.asset.asking_price, lang)}`} href={`/${lang}/app/assets/${p.asset.id}`}
                        badges={srcBadge(p.source)} reasons={p.reasons} lang={lang} cats={cats} strat={t.strategies} />
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        )}
    </>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/app/matching">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang).matching;
  return (
    <div>
      <PageHeader title={t.title} sub={t.sub} />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}><Matching lang={lang} searchParams={searchParams} /></Suspense>
    </div>
  );
}
