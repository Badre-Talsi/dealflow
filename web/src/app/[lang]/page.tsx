import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getSite } from "@/i18n/site";
import { sampleMatching } from "@/lib/sample-matching";
import { DemoForm } from "@/components/marketing/DemoForm";
import { Hero } from "@/components/marketing/Hero";
import { MatchPicker } from "@/components/marketing/MatchPicker";
import { PassportSample } from "@/components/marketing/PassportSample";
import { ProductDeck } from "@/components/marketing/ProductDeck";
import { RedactionDemo } from "@/components/marketing/RedactionDemo";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteLink } from "@/components/marketing/SiteLink";
import { SiteNav } from "@/components/marketing/SiteNav";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const s = getSite(lang);

  return (
    <>
      <SiteNav lang={lang} t={s.nav} />
      <main id="contenido">
        <Hero t={s.stage} lang={lang} />

        <section className="band">
          <div className="wrap">
            <h2 className="h-display max-w-[21em]">{s.problem.title}</h2>
            <ul className="mt-12 border-t-2 border-ink-900">
              {s.problem.quotes.map((x) => (
                <li key={x.q} className="grid items-baseline gap-x-16 gap-y-3 border-b border-line py-6 md:grid-cols-[1.15fr_1fr]">
                  <q className="text-[21px] leading-[1.3] lg:text-[26px]">{x.q}</q><p className="max-w-[62ch]">{x.a}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3.5 text-[14px] text-muted">{s.problem.note}</p>
          </div>
        </section>

        <section className="band !pt-0">
          <div className="wrap">
            <h2 className="h-display">{s.questions.title}</h2>
            <ol className="mt-11 grid gap-7 lg:grid-cols-3 lg:gap-0">
              {s.questions.items.map((x) => (
                <li key={x.q} className="border-t-8 border-ink-950 pr-7 pt-4">
                  <h3 className="text-[24px] font-semibold leading-tight">{x.q}</h3>
                  <p className="mt-2">{x.a}</p>
                  {x.soon && <p className="mt-2 text-[14px] font-semibold text-muted">{s.questions.soon}</p>}
                  {x.link && <a href={x.href} className="link mt-1">{x.link}<span className="sr-only">: {x.q}</span></a>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pasaporte" className="band bg-mist">
          <div className="wrap split">
            <div>
              <span className="tag">{s.passport.soon}</span>
              <h2 className="h-display mt-4">{s.passport.title}</h2>
              <p className="lead mt-5">{s.passport.body}</p>
              <ul className="mt-6">{s.passport.points.map((x) => <li key={x} className="border-b border-ink-900/15 py-3">{x}</li>)}</ul>
            </div>
            <PassportSample t={s.passport.sample} />
          </div>
        </section>

        <section id="cruce" className="band"><div className="wrap"><MatchPicker t={s.cross} assets={sampleMatching(lang)} /></div></section>

        <section id="product" className="band bg-mist">
          <div className="wrap">
            <h2 className="h-display">{s.product.title}</h2>
            <p className="lead mb-10 mt-4">{s.product.body}</p>
            <ProductDeck t={s.product} />
            <div className="mt-12 grid gap-10 md:grid-cols-[1.9fr_1fr]">
              <div>
                <h3 className="text-[18px] font-semibold">{s.product.alsoTitle}</h3>
                <ul className="mt-3 grid gap-x-10 gap-y-2 sm:grid-cols-2">{s.product.also.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div>
                <h3 className="text-[18px] font-semibold">{s.product.devTitle}</h3>
                <ul className="mt-3 grid gap-y-2 text-muted">{s.product.dev.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
          </div>
        </section>

        <section id="process" className="band">
          <div className="wrap">
            <h2 className="h-display">{t.lifecycle.title}</h2>
            <p className="lead mt-4">{t.lifecycle.body}</p>
            <ol className="mt-11 grid grid-cols-2 gap-y-8 lg:grid-cols-4">
              {t.lifecycle.stages.map((x) => (
                <li key={x.title} className={`pr-5 pt-3.5 ${"soon" in x ? "border-t-8 border-double border-line" : "border-t-8 border-ink-900"}`}>
                  <h3 className="text-[20px] font-semibold leading-tight">{x.title}</h3>
                  <p className="mt-1.5 text-[15px]">{x.body}</p>
                  {"soon" in x && <p className="mt-1.5 text-[14px] font-semibold text-muted">{t.lifecycle.soon}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="studio" className="band bg-mist">
          <div className="wrap">
            <span className="tag">{t.lifecycle.soon}</span>
            <h2 className="h-display mt-4 max-w-[20em]">{t.redaction.title}</h2>
            <p className="lead mb-10 mt-5">{t.redaction.body}</p>
            <RedactionDemo t={t.redaction} />
          </div>
        </section>

        <section className="band">
          <div className="wrap split">
            <h2 className="h-display">{s.audience.title}</h2>
            <dl className="border-t-2 border-ink-900">
              {s.audience.items.map((a) => (
                <div key={a.t} className="border-b border-line py-6"><dt className="text-[22px] font-semibold leading-tight">{a.t}</dt><dd className="mt-2 max-w-[62ch]">{a.d}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section id="security" className="band bg-ink-900 text-paper">
          <div className="wrap">
            <h2 className="h-display">{s.trust.title}</h2>
            <dl className="mt-11 grid gap-x-20 gap-y-8 md:grid-cols-2">
              {s.trust.rows.map((r) => (
                <div key={r.q}><dt className="text-[20px] font-semibold leading-tight">{r.q}</dt><dd className="mt-2 max-w-[54ch] text-muted-dark">{r.a}</dd></div>
              ))}
            </dl>
            <SiteLink href={`/${lang}/seguridad`} className="btn btn-light mt-10">{s.trust.cta}</SiteLink>
          </div>
        </section>

        <section id="pricing" className="band">
          <div className="wrap">
            <h2 className="h-display">{s.pricing.title}</h2>
            <p className="lead mt-4">{s.pricing.sub}</p>
            <table className="prices">
              <thead><tr><td />{s.pricing.plans.map((p) => <th key={p.name} scope="col">{p.name}<small>{p.desc}</small></th>)}</tr></thead>
              <tbody>
                <tr className="prices-main"><th scope="row">{s.pricing.price[0]}</th>{s.pricing.price.slice(1).map((v) => <td key={v}>{v}</td>)}</tr>
                {s.pricing.rows.map(([k, ...v]) => <tr key={k}><th scope="row">{k}</th>{v.map((x) => <td key={x}>{x}</td>)}</tr>)}
                <tr className="prices-cta"><td />{s.pricing.plans.map((p) => <td key={p.name}><a href="#demo" className="btn btn-line" aria-label={`${s.nav.demo}: ${p.name}`}>{s.nav.demo}</a></td>)}</tr>
              </tbody>
              <tbody className="text-muted">
                <tr><th scope="colgroup" colSpan={4} className="!pt-7">{s.pricing.laterTitle}</th></tr>
                {s.pricing.later.map(([k, ...v]) => <tr key={k}><th scope="row">{k}</th>{v.map((x) => <td key={x}>{x}</td>)}</tr>)}
              </tbody>
            </table>
            <p className="mt-4 text-[14px] text-muted">{s.pricing.note}</p>
            <div className="mt-12 grid gap-x-12 gap-y-6 border-2 border-ink-900 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-center" data-testid="institutional">
              <div><h3 className="text-[26px] font-semibold leading-tight">{s.pricing.institutional.title}</h3><p className="mt-2 text-[20px]">{s.pricing.institutional.price}</p></div>
              <ul className="grid gap-1.5">{s.pricing.institutional.points.map((x) => <li key={x}>{x}</li>)}</ul>
              <a href="#demo" className="btn btn-dark">{s.pricing.institutional.cta}</a>
            </div>
          </div>
        </section>

        <section className="band bg-mist">
          <div className="wrap split">
            <h2 className="h-display">{s.origin.title}</h2>
            <div className="max-w-[62ch]"><p className="text-[19px]">{s.origin.lead}</p><p className="mt-4">{s.origin.body}</p><SiteLink href={`/${lang}/empresa`} className="link mt-2">{s.origin.link}</SiteLink></div>
          </div>
        </section>

        <section id="demo" className="band bg-ink-950 text-paper">
          <div className="wrap split">
            <div>
              <h2 className="h-display">{s.demo.title}</h2>
              <p className="lead mt-5 !text-paper/90">{s.demo.body}</p>
              <ul className="mt-6 grid gap-1.5 text-muted-dark">{s.demo.points.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="bg-white p-5 text-ink-900 sm:p-8"><DemoForm t={t.demo} lang={lang} /></div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
