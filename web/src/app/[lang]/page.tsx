import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getHome, type ServiceState } from "@/i18n/home";
import { getSite } from "@/i18n/site";
import { blindSheetsReady } from "@/lib/features";
import { sampleMatch } from "@/lib/sample-matching";
import { millions, dec, paths, PORTFOLIO, REGION, snapshot, urgency } from "@/lib/sample-portfolio";
import { pageMeta } from "@/lib/seo";
import { BadYear } from "@/components/marketing/BadYear";
import { Covered } from "@/components/marketing/Covered";
import { DemoForm } from "@/components/marketing/DemoForm";
import { PapersFigure, VaultFigure } from "@/components/marketing/Figures";
import { Flight } from "@/components/marketing/Flight";
import { ProductDeck } from "@/components/marketing/ProductDeck";
import { Seal } from "@/components/marketing/Seal";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteLink } from "@/components/marketing/SiteLink";
import { SiteNav } from "@/components/marketing/SiteNav";
import { WhoSees } from "@/components/marketing/WhoSees";

const COLOR = ["#3f6cc0", "#f0b43c", "#cf2c37"];

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getHome(lang).meta;
  return pageMeta(lang, "", t.title, t.description);
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getHome(lang), s = getSite(lang), form = getDictionary(lang).demo, blind = await blindSheetsReady();
  const live = (x: ServiceState) => x === "live" || (x === "blind" && blind);
  /** The demo is a static page outside the router, so these are plain links. */
  const demo = (screen = "") => `/${lang}/demo#app${screen && `/${screen}`}`;

  const total = snapshot(), worth = Object.fromEntries(total.rows.map((r) => [r.id, r.value])) as Record<string, number>;
  const assets = PORTFOLIO.map((a) => ({ id: a.id, at: a.at, ...t.assets[a.id], price: millions(worth[a.id], lang, 0), value: worth[a.id], debt: a.plan.debt, color: COLOR[urgency(a.next)] }));
  const plan = paths("L04"), routes = (["keep", "improve", "refinance", "sell"] as const).map((k) => [t.scenes.value.paths[k], plan[k]] as const), top = Math.max(...routes.map((r) => r[1]));
  const hotel = paths("H01"), low = lang === "es" ? dec(hotel.min, lang) : millions(hotel.min, lang);
  const fill: Record<string, string> = { value: millions(worth.H01, lang), debt: millions(PORTFOLIO[0].plan.debt, lang), range: t.who.range(low, millions(hotel.max, lang)) };
  const { h, p, label, fields, note } = t.who;
  const best = sampleMatch(), sheet = t.sale.sheet, sc = t.scenes;

  const actions = <div className="actions"><a href={demo()} className="btn btn-light">{t.openDemo}</a><a href="#demo" className="btn btn-ghost">{t.meet}</a></div>;
  const scenes = [
    <><h1>{sc.all.h}</h1><p>{sc.all.p}</p>{actions}</>,
    <><h2>{sc.papers.h}</h2><p>{sc.papers.p}</p>
      <div className="card"><h3>{sc.papers.card}</h3><ul>{sc.papers.rows.map(([k, v, bad]) => <li key={k}><b>{k}</b><span className={bad ? "text-wax font-semibold" : "text-muted"}>{v}</span></li>)}</ul><p>{sc.papers.note}</p></div></>,
    <><h2>{sc.dates.h}</h2><p>{sc.dates.p}</p>
      <div className="card"><h3>{sc.dates.card}</h3><ul>{sc.dates.rows.map(([k, where, when, soon]) => <li key={k}><span><b>{k}</b><small>{where}</small></span><span className={soon ? "whitespace-nowrap text-wax font-semibold" : "whitespace-nowrap"}>{when}</span></li>)}</ul><p>{sc.dates.note}</p></div></>,
    <><h2>{sc.value.h}</h2><p>{sc.value.p}</p>
      <div className="card"><h3>{sc.value.card(lang === "es" ? dec(plan.min, lang) : millions(plan.min, lang), millions(plan.max, lang))}</h3>
        <ul>{routes.map(([k, v]) => <li key={k} className="card-bar"><b>{k}</b><i style={{ width: `${(v / top) * 100}%` }} data-top={v === top} /><span>{millions(v, lang)}</span></li>)}</ul><p>{sc.value.note}</p></div></>,
    <><h2>{sc.sale.h}</h2><p>{sc.sale.p}</p>
      <div className="card"><h3>{sc.sale.card}</h3><ul>{sc.sale.rows.map(([k, v], i) => <li key={k}><b>{k}</b><span>{v || <Covered label={t.hidden} width={[0, 0, 14, 11, 16][i]} />}</span></li>)}</ul></div></>,
    <><h2>{sc.future.h}</h2><p>{sc.future.p(PORTFOLIO.length, new Set(PORTFOLIO.map((a) => a.owner)).size, millions(total.value, lang, 0))}</p>
      <div className="actions"><a href={demo()} className="btn btn-light">{t.openDemo}</a><a href="#mal-momento" className="btn btn-ghost">{sc.future.on}</a></div></>,
  ];

  return (
    <>
      <SiteNav lang={lang} t={s.nav} over="inicio" />
      <main id="contenido">
        <Flight t={{ ...t.flight, fictional: t.fictional }} assets={assets} region={REGION} scenes={scenes} />

        <section id="mal-momento" className="band"><div className="wrap"><BadYear lang={lang} t={t.badYear} names={Object.fromEntries(PORTFOLIO.map((a) => [a.id, t.assets[a.id].name])) as Record<(typeof PORTFOLIO)[number]["id"], string>} /></div></section>

        <section id="papeles" className="band bg-mist">
          <div className="wrap pair pair-flip">
            <PapersFigure t={{ figure: t.papers.figure, rest: t.papers.rest, restBody: t.papers.restBody, list: t.papers.list }} />
            <div>
              <h2 className="h-section">{t.papers.h}</h2><p className="lead mt-5">{t.papers.p}</p>
              <a href={demo("documentos")} className="btn btn-dark mt-8">{t.papers.cta}</a><p className="small mt-6">{t.papers.note}</p>
            </div>
          </div>
        </section>

        <section id="quien" className="band">
          <div className="wrap"><WhoSees t={{ h, p, label, fields, note, roles: t.who.roles.map((r) => ({ ...r, rows: r.rows.map((v) => (v && fill[v]) || v) })) }} hidden={t.hidden} seal={[s.seal.open, s.seal.closed]} /></div>
        </section>

        <section id="venta" className="band bg-plaster">
          <div className="wrap pair pair-top">
            <div>
              <h2 className="h-section">{t.sale.h}</h2><p className="lead mt-5">{t.sale.p}</p>
              <article className="match" data-testid="sample-match">
                <div className="match-score">{best.score}<small>{t.sale.of100}</small></div>
                <div><h3>{t.sale.buyer}</h3><ul>{best.reasons.map((r) => <li key={r.key} data-ok={r.ok}><span className="sr-only">{r.ok ? t.sale.fits : t.sale.fails}: </span>{t.sale.reasons[r.key]}</li>)}</ul></div>
              </article>
              <p className="small mt-4">{t.sale.note}</p>
              <a href={demo("inmueble/H01/vender")} className="btn btn-dark mt-7">{t.sale.cta}</a>
            </div>
            <article className="sheet">
              <header><p>{sheet.code}</p><h3>{sheet.title}</h3></header>
              <div>
                <dl>{sheet.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                <p>{sheet.body}</p>
                <h4>{sheet.pointsTitle}</h4><ul>{sheet.points.map((x) => <li key={x}>{x}</li>)}</ul>
                <h4>{sheet.contactTitle}</h4><p>{sheet.contact}</p>
                <p className="small">{sheet.scope}</p>
              </div>
            </article>
          </div>
        </section>

        <section id="servicios" className="band">
          <div className="wrap">
            <h2 className="h-section">{t.services.h}</h2><p className="lead mt-5">{t.services.p}</p>
            <div className="services">
              {t.services.groups.map((g) => (
                <div key={g.name}><h3>{g.name}</h3>
                  {g.items.map((x) => <a key={x.name} href={demo(x.open)}><b>{x.name}</b><span data-live={live(x.state)}>{live(x.state) ? t.live : t.soon}</span><small>{x.body}</small></a>)}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="aplicacion" className="band bg-mist">
          <div className="wrap"><h2 className="h-section">{t.app.h}</h2><p className="lead mb-10 mt-5">{t.app.p}</p><ProductDeck t={t.app} /></div>
        </section>

        <section id="seguridad" className="band bg-ink-950 text-paper">
          <div className="wrap">
            <div className="pair"><div><h2 className="h-section">{t.trust.h}</h2><p className="lead mt-5">{t.trust.p}</p></div><VaultFigure label={t.trust.figure} /></div>
            <dl className="answers">{t.trust.rows.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
            <SiteLink href={`/${lang}/seguridad`} className="btn btn-light mt-12">{t.trust.cta}</SiteLink>
          </div>
        </section>

        <section id="precio" className="band bg-plaster">
          <div className="wrap">
            <h2 className="h-section">{t.start.h}</h2>
            <ol className="steps">{t.start.steps.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
            <table className="plans">
              <thead><tr><td />{t.start.plans.map(([n, d]) => <th key={n} scope="col">{n}<small>{d}</small></th>)}</tr></thead>
              <tbody>{[t.start.price, ...t.start.rows].map(([k, ...v], i) => <tr key={k} data-main={i === 0}><th scope="row">{k}</th>{v.map((x, j) => <td key={j} data-label={t.start.plans[j][0]}>{x}</td>)}</tr>)}</tbody>
            </table>
            <p className="small mt-4">{t.start.note}</p>
          </div>
        </section>

        <section id="demo" className="band bg-wax text-paper">
          <div className="wrap pair pair-top">
            <div>
              <h2 className="h-section">{t.meeting.h}</h2><p className="lead mt-5">{t.meeting.p}</p><p className="mt-8 max-w-[34em]">{t.meeting.origin}</p>
            </div>
            <div className="form-card"><DemoForm t={form} lang={lang} /><Seal className="form-seal" /></div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
