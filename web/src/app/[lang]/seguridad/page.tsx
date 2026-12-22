import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VaultStage } from "@/components/app/VaultStage";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteLink } from "@/components/marketing/SiteLink";
import { SiteNav } from "@/components/marketing/SiteNav";
import { hasLocale } from "@/i18n/config";
import { getSite } from "@/i18n/site";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/seguridad">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getSite(lang).security;
  return pageMeta(lang, "/seguridad", t.metaTitle, t.metaDescription);
}

const dot = { live: "bg-verified", dev: "bg-brass", none: "border border-muted" } as const;

export default async function Page({ params }: PageProps<"/[lang]/seguridad">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const site = getSite(lang), t = site.security;
  return (
    <>
      <SiteNav lang={lang} t={site.nav} path="seguridad" />
      <main id="contenido">
        <section className="relative isolate overflow-hidden bg-ink-950 pt-[68px] text-paper">
          <div className="auth-glow pointer-events-none absolute inset-0 -z-10" />
          <div className="wrap grid items-center gap-6 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-20">
            <div>
              <h1 className="h-hero">{t.title}</h1>
              <p className="lead mt-7 !text-paper/80">{t.intro}</p>
              <p className="mt-6 text-[14.5px] text-muted-dark">{t.updated}</p>
            </div>
            <VaultStage className="pointer-events-none h-[320px] w-full sm:h-[420px] lg:h-[520px]" />
          </div>
        </section>

        <section className="bg-paper">
          <div className="wrap py-20 lg:py-32">
            {t.sections.map((x) => (
              <div key={x.h} className="grid gap-3 border-t border-line py-9 first:border-ink-900 md:grid-cols-[1fr_1.6fr] md:gap-12 lg:py-12">
                <h2 className="font-display text-[28px] leading-tight lg:text-[34px]">{x.h}</h2>
                <p className="max-w-[38em] text-[17px] leading-8 text-ink-800">{x.p}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-mist">
          <div className="wrap grid gap-16 py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-32">
            <div>
              <h2 className="font-display text-[34px] leading-tight lg:text-[44px]">{t.statusTitle}</h2>
              <table className="mt-8 w-full text-left text-[16px]">
                <thead className="text-[14px] text-muted"><tr>{t.statusHead.map((h) => <th key={h} className="border-b border-ink-900 pb-3 font-normal last:w-[9.5em]">{h}</th>)}</tr></thead>
                <tbody>
                  {t.status.map(([f, st]) => (
                    <tr key={f} className="border-b border-ink-900/10 align-baseline">
                      <td className="py-3.5 pr-5">{f}</td>
                      <td className="whitespace-nowrap py-3.5"><span className={`mr-2.5 inline-block h-2 w-2 rounded-full ${dot[st]}`} aria-hidden="true" />{t.statusLabels[st]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="font-display text-[34px] leading-tight lg:text-[44px]">{t.providersTitle}</h2>
              <dl className="mt-8 border-t border-ink-900">
                {t.providers.map(([name, what, where]) => (
                  <div key={name} className="border-b border-ink-900/10 py-5">
                    <dt className="text-[18px] font-medium">{name}</dt>
                    <dd className="mt-1 text-[16px] leading-7 text-ink-800">{what}.<br />{where}.</dd>
                  </div>
                ))}
              </dl>
              <h2 className="mt-14 text-[18px] font-medium">{t.legalTitle}</h2>
              <p className="mt-3 text-[16px] leading-7 text-ink-800">{t.legal}</p>
            </div>
          </div>
        </section>

        <section className="bg-ink-900 text-paper">
          <div className="wrap flex flex-col items-start gap-7 py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
            <h2 className="max-w-[18em] font-display text-[32px] leading-tight lg:text-[42px]">{t.cta}</h2>
            <SiteLink href={`/${lang}#demo`} className="btn btn-brass">{t.ctaLink}</SiteLink>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
