import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Seal } from "@/components/marketing/Seal";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteLink } from "@/components/marketing/SiteLink";
import { SiteNav } from "@/components/marketing/SiteNav";
import { hasLocale } from "@/i18n/config";
import { ENTITY } from "@/i18n/legal";
import { getSite } from "@/i18n/site";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/empresa">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getSite(lang).company;
  return pageMeta(lang, "/empresa", t.metaTitle, t.metaDescription);
}

export default async function Page({ params }: PageProps<"/[lang]/empresa">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const site = getSite(lang), t = site.company;
  const entity = [[t.entity.name, ENTITY.name], [t.entity.cif, ENTITY.cif], [t.entity.address, ENTITY.address], [t.entity.registry, ENTITY.registry]].filter((r): r is [string, string] => !!r[1]);
  return (
    <>
      <SiteNav lang={lang} t={site.nav} path="empresa" />
      <main id="contenido">
        <section className="relative isolate overflow-hidden bg-ink-950 pt-[68px] text-paper">
          <div className="wrap grid items-center gap-6 py-16 lg:grid-cols-[1.25fr_1fr] lg:py-20">
            <div>
              <h1 className="h-hero">{t.title}</h1>
              <p className="lead mt-7 !text-paper/80">{t.intro}</p>
            </div>
            <Seal className="max-w-[200px] sm:max-w-[260px] lg:max-w-[340px] lg:justify-self-end" />
          </div>
        </section>

        <section className="bg-paper">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.6fr] lg:py-32">
            <h2 className="h-display">{t.principlesTitle}</h2>
            <div className="divide-y divide-line">
              {t.principles.map((x) => (
                <div key={x.h} className="py-8 first:pt-0 last:pb-0 lg:py-10">
                  <h3 className="text-[22px] font-semibold leading-tight lg:text-[26px]">{x.h}</h3>
                  <p className="mt-3 max-w-[36em] text-[17px] leading-8 text-ink-800">{x.p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-mist">
          <div className="wrap grid gap-16 py-20 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <div>
              <h2 className="h-display">{t.stageTitle}</h2>
              <p className="lead mt-6">{t.stage}</p>
              <SiteLink href={`/${lang}#demo`} className="btn btn-dark mt-9">{t.ctaLink}</SiteLink>
            </div>
            <div>
              <h2 className="text-[18px] font-semibold">{t.entityTitle}</h2>
              <dl className="mt-5 border-t border-ink-900 text-[16px]">
                {entity.map(([k, v]) => (
                  <div key={k} className="grid gap-1 border-b border-ink-900/10 py-4 sm:grid-cols-[9em_1fr]">
                    <dt className="text-muted">{k}</dt><dd className="leading-7">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
