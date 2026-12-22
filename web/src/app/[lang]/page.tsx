import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getSite } from "@/i18n/site";
import { VaultStage } from "@/components/app/VaultStage";
import { AssetStage } from "@/components/marketing/AssetStage";
import { DemoForm } from "@/components/marketing/DemoForm";
import { Lifecycle } from "@/components/marketing/Lifecycle";
import { MatchingConstellation } from "@/components/marketing/MatchingConstellation";
import { MatchingDemo } from "@/components/marketing/MatchingDemo";
import { ProductDeck } from "@/components/marketing/ProductDeck";
import { RedactionDemo } from "@/components/marketing/RedactionDemo";
import { Reveal } from "@/components/marketing/Reveal";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteNav } from "@/components/marketing/SiteNav";
import { ToolScatter } from "@/components/marketing/ToolScatter";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const s = getSite(lang);

  return (
    <>
      <SiteNav lang={lang} t={s.nav} />
      <main id="contenido">
        <AssetStage t={s.stage} lang={lang} />

        <section className="overflow-hidden bg-paper">
          <div className="wrap grid items-center gap-14 py-24 lg:grid-cols-[1.15fr_1fr] lg:py-40">
            <Reveal>
              <h2 className="h-display">{s.problem.title}</h2>
              <p className="lead mt-7">{s.problem.body}</p>
            </Reveal>
            <ToolScatter tools={s.problem.tools} label={s.problem.unified} />
          </div>
        </section>

        <section id="product" className="overflow-hidden bg-mist">
          <div className="wrap py-24 lg:py-36">
            <Reveal className="mb-12 max-w-[760px] lg:mb-16">
              <h2 className="h-display">{s.product.title}</h2>
              <p className="lead mt-6">{s.product.body}</p>
            </Reveal>
            <ProductDeck t={s.product} />
            <div className="mt-16 grid gap-10 border-t border-ink-900/15 pt-8 text-[16px] md:grid-cols-[1.9fr_1fr] lg:mt-24">
              <div>
                <h3 className="font-medium">{s.product.alsoTitle}</h3>
                <ul className="mt-4 grid gap-x-10 gap-y-2.5 text-ink-800 sm:grid-cols-2">{s.product.also.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div>
                <h3 className="font-medium">{s.product.devTitle}</h3>
                <ul className="mt-4 grid gap-y-2.5 text-muted">{s.product.dev.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
          </div>
        </section>

        <section id="process" className="relative bg-ink-950 text-paper">
          <div className="wrap pt-24 lg:pt-36">
            <Reveal className="max-w-[820px]">
              <h2 className="h-display">{t.lifecycle.title}</h2>
              <p className="lead mt-6 !text-muted-dark">{t.lifecycle.body}</p>
            </Reveal>
          </div>
          <Lifecycle stages={t.lifecycle.stages} soon={t.lifecycle.soon} />
        </section>

        <section className="overflow-hidden bg-ink-950 text-paper">
          <div className="wrap grid gap-14 pb-28 pt-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:pb-40 lg:pt-28">
            <Reveal>
              <h2 className="h-display">{t.matching.title}</h2>
              <p className="lead mt-6 !text-muted-dark">{t.matching.body}</p>
              <MatchingConstellation matches={t.matching.rows.map((r) => ({ name: r.name, score: r.score }))} />
            </Reveal>
            <Reveal delay={120}><MatchingDemo t={t.matching} /></Reveal>
          </div>
        </section>

        <section id="studio" className="bg-paper">
          <div className="wrap py-24 lg:py-36">
            <Reveal className="mb-12 max-w-[820px] lg:mb-16">
              <span className="tag">{t.lifecycle.soon}</span>
              <h2 className="h-display mt-5">{t.redaction.title}</h2>
              <p className="lead mt-6">{t.redaction.body}</p>
            </Reveal>
            <Reveal><RedactionDemo t={t.redaction} /></Reveal>
          </div>
        </section>

        <section className="bg-ink-900 text-paper">
          <div className="wrap grid gap-14 py-24 lg:grid-cols-[0.95fr_1.2fr] lg:py-36">
            <h2 className="h-display lg:sticky lg:top-32 lg:self-start">{s.audience.title}</h2>
            <div className="divide-y divide-line-dark">
              {s.audience.items.map((a) => (
                <Reveal key={a.t} className="py-9 first:pt-0 last:pb-0 lg:py-12">
                  <h3 className="font-display text-[30px] leading-tight lg:text-[36px]">{a.t}</h3>
                  <p className="mt-3 max-w-[34em] text-[17px] leading-7 text-muted-dark">{a.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="security" className="bg-paper">
          <div className="wrap py-24 lg:py-36">
            <h2 className="h-display max-w-[15em]">{s.trust.title}</h2>
            <dl className="mt-12 border-t border-ink-900 lg:mt-16">
              {s.trust.rows.map((r) => (
                <div key={r.q} className="grid gap-2 border-b border-line py-7 md:grid-cols-[1fr_1.35fr] md:gap-12 lg:py-8">
                  <dt className="text-[18px] font-medium">{r.q}</dt>
                  <dd className="max-w-[36em] text-[17px] leading-7 text-ink-800">{r.a}</dd>
                </div>
              ))}
            </dl>
            <Link href={`/${lang}/seguridad`} className="btn btn-dark mt-10">{s.trust.cta}</Link>
          </div>
        </section>

        <section id="pricing" className="bg-mist">
          <div className="wrap py-24 lg:py-36">
            <Reveal className="max-w-[820px]">
              <h2 className="h-display">{s.pricing.title}</h2>
              <p className="lead mt-6">{s.pricing.sub}</p>
            </Reveal>
            <div className="mt-12 grid gap-10 rounded-2xl bg-ink-900 p-7 text-paper sm:p-10 lg:mt-16 lg:grid-cols-[1.25fr_1fr] lg:p-14">
              <div>
                <h3 className="font-display text-[38px] leading-none lg:text-[52px]">{s.pricing.institutional.name}</h3>
                <p className="mt-5 max-w-[30em] text-[17px] leading-7 text-muted-dark">{s.pricing.institutional.body}</p>
                <a href="#demo" className="btn btn-brass mt-8">{s.pricing.institutional.cta}</a>
              </div>
              <div className="lg:border-l lg:border-line-dark lg:pl-14">
                <p className="font-display text-[30px] leading-none text-[#e3c79b]">{s.pricing.institutional.price}</p>
                <ul className="mt-5 divide-y divide-line-dark text-[16px]">{s.pricing.institutional.points.map((x) => <li key={x} className="py-3">{x}</li>)}</ul>
              </div>
            </div>
            <div className="mt-6 grid overflow-hidden rounded-2xl border border-line bg-white max-lg:divide-y lg:grid-cols-3 lg:divide-x divide-line">
              {s.pricing.plans.map((p) => (
                <div key={p.name} className="flex flex-col p-7 sm:p-9">
                  <h3 className="text-[19px] font-medium">{p.name}</h3>
                  <p className="mt-1 text-[15.5px] text-muted">{p.desc}</p>
                  <p className="mt-7 flex items-baseline gap-2"><span className="font-display text-[50px] leading-none tabular-nums">{p.price}</span><span className="text-[15px] text-muted">{s.pricing.perMonth}</span></p>
                  <ul className="mt-6 space-y-2 text-[16px]">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                  <p className="mb-8 mt-5 text-[14.5px] leading-6 text-muted">{s.pricing.laterLabel}: {p.later}.</p>
                  <a href="#demo" className="btn btn-line mt-auto">{s.pricing.cta}</a>
                </div>
              ))}
            </div>
            <p className="mt-6 text-[15px] text-muted">{s.pricing.note}</p>
          </div>
        </section>

        <section id="demo" className="relative isolate overflow-hidden bg-ink-950 text-paper">
          <div className="auth-glow pointer-events-none absolute inset-0 -z-10" />
          <div className="wrap grid items-center gap-12 py-24 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-36">
            <div>
              <h2 className="h-display">{s.demo.title}</h2>
              <p className="lead mt-6 !text-muted-dark">{s.demo.body}</p>
              <VaultStage className="pointer-events-none mt-6 h-[280px] w-full max-w-[440px] sm:h-[340px]" />
            </div>
            <div>
              <div className="auth-card rounded-2xl bg-paper p-6 text-ink-900 sm:p-9"><DemoForm t={t.demo} lang={lang} /></div>
              <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[14.5px] text-muted-dark">{s.demo.points.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
