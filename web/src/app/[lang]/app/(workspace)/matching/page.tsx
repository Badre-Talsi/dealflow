import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getModuleDictionary } from "@/i18n/modules";
import { money } from "@/lib/format";
import { loadMatching } from "@/lib/match-data";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/app/PageHeader";
import { MatchRow } from "@/components/app/MatchRow";

async function Matching({ lang, searchParams }: { lang: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = getModuleDictionary(lang);
  const mt = t.matching;
  const view = (await searchParams).view === "investor" ? "investor" : "asset";
  const d = await loadMatching(lang);
  const cats = t.categories;
  const srcBadge = (s: string) => <Badge tone={s === "stated_by_investor" ? "verified" : "brass"}>{t.criteriaSource[s]}</Badge>;
  const stats: [string, number][] = [[mt.stats.assets, d.assets.length], [mt.stats.withCriteria, d.withCriteria], [mt.stats.pairs, d.pairs.length], [mt.stats.near, d.nearPairs.length]];
  const tab = (v: string, label: string) => (
    <Link href={`/${lang}/app/matching${v === "investor" ? "?view=investor" : ""}`} aria-current={view === v ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 text-[13px] transition ${view === v ? "bg-ink-900 font-medium text-paper" : "text-muted hover:text-ink-900"}`}>{label}</Link>
  );

  // Group pairs by investor for the investor view.
  const byInvestor = new Map<string, typeof d.pairs>();
  for (const p of d.pairs) byInvestor.set(p.investor_id, [...(byInvestor.get(p.investor_id) ?? []), p]);
  const investorsSorted = [...byInvestor.values()].map((ps) => ps.sort((a, b) => b.score - a.score)).sort((a, b) => b[0].score - a[0].score || b.length - a.length);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-white p-4">
            <div className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</div>
            <div className="mt-2 text-[26px] font-medium leading-none tabular-nums">{v}</div>
          </div>
        ))}
      </div>
      {d.withoutCriteria > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-5 py-3 text-[13.5px]">
          <span>{mt.missing(d.withoutCriteria)}</span>
          <span className="flex gap-4"><Link href={`/${lang}/app/investors/import`} className="font-medium underline">{t.importer.cta}</Link><Link href={`/${lang}/app/investors`} className="font-medium underline">{mt.missingCta}</Link></span>
        </div>
      )}
      <p className="mt-4 text-[12.5px] text-muted">{mt.disclaimer}{d.blocked > 0 ? ` ${mt.doNotContact}` : ""}</p>

      <div className="mt-5 inline-flex gap-1 rounded-lg border border-line bg-white p-1">{tab("asset", mt.byAsset)}{tab("investor", mt.byInvestor)}</div>

      {d.assets.length === 0 ? <Card className="mt-4 p-10 text-center text-[14px] text-muted">{mt.noAssets}</Card>
        : d.withCriteria === 0 ? <Card className="mt-4 p-10 text-center text-[14px] text-muted">{mt.noInvestors}</Card>
        : view === "asset" ? (
          <div className="mt-4 grid gap-4">
            {d.byAsset.map(({ asset: a, good, near }) => (
              <Card key={a.id} className="p-6" >
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <Link href={`/${lang}/app/assets/${a.id}`} className="text-[16px] font-medium hover:underline">{a.name}</Link>
                    <div className="text-[12.5px] text-muted"><span className="font-mono">{a.reference}</span> · {cats[a.category]} · {[a.region ?? a.city, a.country_code].filter(Boolean).join(", ")} · {money(a.asking_price, lang)}</div>
                  </div>
                  <span className="font-mono text-[12px] text-muted">{good.length} {mt.stats.pairs.toLowerCase()}</span>
                </div>
                {good.length === 0 ? <p className="pt-3 text-[13.5px] text-muted">{mt.none}</p> : (
                  <ul className="divide-y divide-line">
                    {good.slice(0, 6).map((p) => (
                      <MatchRow key={p.investor_id} score={p.score} title={p.investor.name} sub={p.investor.company} href={`/${lang}/app/investors/${p.investor_id}`}
                        badges={<><Badge>{t.relationship[p.investor.relationship_status]}</Badge>{srcBadge(p.source)}</>} reasons={p.reasons} lang={lang} cats={cats} strat={t.strategies} />
                    ))}
                  </ul>
                )}
                {near.length > 0 && (
                  <details className="mt-2 rounded-lg bg-mist/60 px-4 py-2">
                    <summary className="cursor-pointer text-[13px] font-medium">{mt.nearTitle} · {near.length}</summary>
                    <ul className="divide-y divide-line">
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
          <div className="mt-4 grid gap-4">
            {investorsSorted.length === 0 && <Card className="p-10 text-center text-[14px] text-muted">{mt.none}</Card>}
            {investorsSorted.map((ps) => {
              const inv = ps[0].investor;
              return (
                <Card key={inv.id} className="p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
                    <div>
                      <Link href={`/${lang}/app/investors/${inv.id}`} className="text-[16px] font-medium hover:underline">{inv.name}</Link>
                      <div className="text-[12.5px] text-muted">{[inv.company, t.investorType[inv.investor_type ?? "other"], t.relationship[inv.relationship_status]].filter(Boolean).join(" · ")}</div>
                    </div>
                    <span className="font-mono text-[12px] text-muted">{ps.length} {mt.stats.pairs.toLowerCase()}</span>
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
