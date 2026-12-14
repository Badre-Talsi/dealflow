import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/i18n/config";
import { ENTITY, LEGAL_DOCS, type Chunk, type LegalDoc, getLegalPage, isDraft, legalLabels } from "@/i18n/legal";
import { Logo } from "@/components/marketing/Logo";

export function generateStaticParams() {
  return locales.flatMap((lang) => LEGAL_DOCS.map((doc) => ({ lang, doc })));
}

const isDoc = (d: string): d is LegalDoc => (LEGAL_DOCS as readonly string[]).includes(d);

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[doc]">): Promise<Metadata> {
  const { lang, doc } = await params;
  if (!hasLocale(lang) || !isDoc(doc)) return {};
  return { title: `${getLegalPage(doc, lang).title} — Dealflow` };
}

function Text({ chunks, pending }: { chunks: Chunk[]; pending: string }) {
  return (
    <>
      {chunks.map((c, i) =>
        typeof c === "string" ? <span key={i}>{c}</span> : (
          <mark key={i} className="rounded bg-warning/15 px-1 text-warning">[{c.pending}: {pending}]</mark>
        ),
      )}
    </>
  );
}

export default async function Page({ params }: PageProps<"/[lang]/legal/[doc]">) {
  const { lang, doc } = await params;
  if (!hasLocale(lang) || !isDoc(doc)) notFound();
  const page = getLegalPage(doc, lang);
  const L = legalLabels(lang);
  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-6 py-5">
          <Link href={`/${lang}`} aria-label="Dealflow"><Logo /></Link>
          <Link href={`/${lang}`} className="text-[13px] text-muted hover:text-ink-900">← {L.back}</Link>
        </div>
      </header>
      <article className="mx-auto max-w-[860px] px-6 py-14">
        <nav className="mb-8 flex flex-wrap gap-2 text-[13px]" aria-label="Legal">
          {LEGAL_DOCS.map((d) => (
            <Link key={d} href={`/${lang}/legal/${d}`} aria-current={d === doc ? "page" : undefined}
              className={`rounded-full border px-3 py-1 ${d === doc ? "border-ink-900 bg-ink-900 text-paper" : "border-line text-muted hover:border-ink-600"}`}>
              {L.nav[d]}
            </Link>
          ))}
        </nav>
        <h1 className="font-display text-[44px] leading-tight">{page.title}</h1>
        <p className="mt-2 text-[13px] text-muted">{L.updated}: {ENTITY.updated}</p>
        {isDraft() && <p className="mt-6 rounded-md border border-warning/30 bg-warning/10 px-4 py-3 text-[13px] text-ink-800">{L.draft}</p>}
        {page.intro && <p className="mt-8 text-[15.5px] leading-7 text-ink-800"><Text chunks={page.intro} pending={L.pending} /></p>}
        {page.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-[18px] font-medium">{s.h}</h2>
            {s.p.map((para, i) => <p key={i} className="mt-3 text-[15px] leading-7 text-ink-800"><Text chunks={para} pending={L.pending} /></p>)}
          </section>
        ))}
      </article>
    </main>
  );
}
