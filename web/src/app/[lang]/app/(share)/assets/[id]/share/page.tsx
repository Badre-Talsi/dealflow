import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getModuleDictionary, type ModuleDictionary } from "@/i18n/modules";
import { checkBlindText, isStale, loadBlindSheet, sheetText } from "@/lib/blind-sheet";
import { day } from "@/lib/format";
import { requireOrg } from "@/lib/session";
import { loadShareSheet } from "@/lib/share-sheet";
import { Card, Figures, Skeleton, buttonClass } from "@/components/ui/primitives";
import { BlindSheetForm } from "@/components/app/BlindSheetForm";
import { ViewTabs } from "@/components/app/ViewSwitch";
import { approveSheet, saveSheet } from "./actions";

/** The tab title never carries the asset's name: it stays in the browser history. */
export async function generateMetadata({ params }: PageProps<"/[lang]/app/assets/[id]/share">): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${getModuleDictionary(hasLocale(lang) ? lang : "es").share.tab} · Lacrion`, robots: { index: false, follow: false } };
}

async function Sheet({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getModuleDictionary(lang), s = t.share;
  const [now, { ready, sheet: blind }, { org, isAdmin }] = await Promise.all([loadShareSheet(lang, id), loadBlindSheet(lang, id), requireOrg(lang)]);
  if (!now) return <Card className="p-8 text-center text-muted">{s.notFound}</Card>;
  // The sheet is written in its own language, whatever language the person uses.
  const own = blind?.lang ?? lang, facts = own === lang ? now : (await loadShareSheet(own, id)) ?? now, o = getModuleDictionary(own).share;
  const canWrite = org.role !== "viewer" && ready;
  const text = blind ?? { lang, summary: s.starter(facts.category, facts.place), highlights: [] as string[], contact: "" };
  const stale = blind?.status === "approved" && isStale(blind.facts, facts), approved = blind?.status === "approved" && !stale;
  const check = blind && canWrite ? await checkBlindText(lang, id, sheetText(blind), blind.contact) : null;
  const pdf = `/${lang}/app/assets/${id}/share/pdf`;
  const kv = (k: string, v: string) => <div><dt className="text-[12px] text-muted">{k}</dt><dd>{v || "—"}</dd></div>;
  return (
    <div data-testid="share-sheet">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ViewTabs internal={s.internal} shareable={s.shareable} current="share" href={`/${lang}/app/assets/${id}`} />
        <p className={stale ? "font-semibold text-wax" : approved ? "text-verified" : "text-muted"} data-testid="sheet-state">
          {!ready ? s.pending : !blind ? s.state.new : stale ? s.state.stale : approved ? s.state.approved(day(blind.approved_at, lang)) : s.state.draft}
        </p>
      </div>
      <div className={canWrite ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]" : ""}>
        <article className="border border-ink-900 bg-white" lang={own} data-testid="sheet-preview">
          <header className="bg-ink-950 px-5 pb-6 pt-4 text-white sm:px-7">
            <p className="flex justify-between gap-4 text-[13px] text-muted-dark"><span>{o.pdf.kicker} {blind?.code}</span></p>
            <h1 className="mt-6 !text-[26px]">{facts.title}</h1>
          </header>
          <div className="grid gap-5 p-5 sm:p-7">
            {facts.figures.length > 0 && <Figures className={facts.figures.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"} items={facts.figures.map((f) => ({ label: o.f[f.key], value: <span className="text-[15px]">{f.value}</span> }))} />}
            <p className="max-w-[65ch] whitespace-pre-line text-[15px] leading-6">{text.summary}</p>
            {text.highlights.length > 0 && <section><h2 className="text-[15px] font-semibold">{o.highlights}</h2><ul className="mt-1.5">{text.highlights.map((h) => <li key={h} className="border-b border-line py-1.5">{h}</li>)}</ul></section>}
            <section><h2 className="text-[15px] font-semibold">{o.profile}</h2><dl className="mt-2 grid gap-x-4 gap-y-2.5 sm:grid-cols-3">{kv(o.type, facts.category)}{kv(o.area, facts.place)}{kv(o.strategy, facts.strategies.join(", "))}</dl></section>
            {text.contact && <section><h2 className="text-[15px] font-semibold">{o.contact}</h2><p className="mt-1">{text.contact}</p></section>}
            <p className="border-t border-line pt-3 text-[12px] text-muted">{o.note}</p>
          </div>
        </article>
        {canWrite && (
          <BlindSheetForm key={id} t={formTexts(s)} save={saveSheet.bind(null, lang, id)} approve={blind ? approveSheet.bind(null, lang, id, blind.updated_at) : null} pdf={approved ? pdf : null}
            canApprove={isAdmin} exists={Boolean(blind)} approved={approved} findings={check?.findings ?? []} full={check?.full ?? true}
            initial={{ lang: text.lang, summary: text.summary, highlights: text.highlights.join("\n"), contact: text.contact }} />
        )}
      </div>
      {!canWrite && approved && <a href={pdf} className={buttonClass("primary", "mt-4")}>{s.download}</a>}
    </div>
  );
}

/** Functions cannot travel to the browser, so only the texts the form needs are passed. */
function formTexts(s: ModuleDictionary["share"]) {
  const { edit, summary, highlights, highlightsHint, contact, contactHint, language, es, en, save, saved, unsaved, download, approve, approveTitle, confirm, onlyAdmin, justApproved, check, clean, partial, warnTitle, checkNote, leak, errors } = s;
  return { edit, summary, highlights, highlightsHint, contact, contactHint, language, es, en, save, saved, unsaved, download, approve, approveTitle, confirm, onlyAdmin, justApproved, check, clean, partial, warnTitle, checkNote, leak, errors };
}

export default function Page({ params }: PageProps<"/[lang]/app/assets/[id]/share">) {
  return <Suspense fallback={<Skeleton className="h-72 w-full" />}><Sheet params={params} /></Suspense>;
}
