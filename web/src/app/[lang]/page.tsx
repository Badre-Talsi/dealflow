import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { Reveal } from "@/components/marketing/Reveal";
import { HeroProduct } from "@/components/marketing/HeroProduct";
import { HeroStage, type HeroCards } from "@/components/marketing/HeroStage";
import { ScrollTilt } from "@/components/marketing/ScrollTilt";
import { Lifecycle } from "@/components/marketing/Lifecycle";
import { RedactionDemo } from "@/components/marketing/RedactionDemo";
import { MatchingDemo } from "@/components/marketing/MatchingDemo";
import { DemoForm } from "@/components/marketing/DemoForm";
import { MatchingConstellation } from "@/components/marketing/MatchingConstellation";
import { DisclosureStack } from "@/components/marketing/DisclosureStack";
import { Tilt } from "@/components/marketing/Tilt";
import { SiteNav } from "@/components/marketing/SiteNav";
import { ToolScatter } from "@/components/marketing/ToolScatter";
import { VaultStage } from "@/components/app/VaultStage";
import { Logo } from "@/components/marketing/Logo";

const Eyebrow = ({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) => (
  <div className={`mb-4 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] ${dark ? "text-brass" : "text-ink-600"}`}>
    <span className={`inline-block h-[2px] w-5 ${dark ? "bg-brass" : "bg-ink-600"}`} />
    {children}
  </div>
);

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const other = lang === "en" ? "es" : "en";

  return (
    <main>
      <SiteNav lang={lang} other={other} t={t.nav} />
      {/* ---------------- HERO (dark, 3D stage) ---------------- */}
      <section className="relative isolate overflow-hidden bg-ink-950 text-paper">
        <div className="relative">
        <HeroStage cards={t.hero.cards as HeroCards} />

        <div className="h-[68px]" aria-hidden="true" />

        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-76px)] max-w-[1280px] flex-col justify-start px-6 pb-[300px] pt-10 lg:min-h-[780px] lg:justify-center lg:pb-28">
          <div className="max-w-[640px]">
            <Eyebrow dark>{t.hero.eyebrow}</Eyebrow>
            <h1 className="font-display text-[44px] leading-[1.02] tracking-[-0.015em] sm:text-[64px] lg:text-[76px]">
              {t.hero.titleA}{" "}
              <span className="redact redact-on-dark italic text-brass-soft">{t.hero.redacted}</span>{" "}
              {t.hero.titleB}
            </h1>
            <p className="mt-7 max-w-[560px] text-[17px] leading-7 text-muted-dark sm:text-[18px]">{t.hero.sub}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#demo" className="rounded-md bg-brass px-5 py-3 text-center text-[15px] font-medium text-ink-950 transition hover:bg-brass-soft">{t.hero.ctaPrimary}</a>
              <a href="#process" className="rounded-md border border-line-dark bg-ink-950/40 px-5 py-3 text-center text-[15px] text-paper backdrop-blur transition hover:border-muted-dark">{t.hero.ctaSecondary} →</a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
              {t.hero.trust.map((x) => (
                <li key={x} className="flex items-center gap-2 text-[12.5px] text-paper/85">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-brass" aria-hidden="true"><path d="M8 1.5 2.5 3.6v4.1c0 3.3 2.3 5.9 5.5 6.8 3.2-.9 5.5-3.5 5.5-6.8V3.6z" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="m5.6 8.1 1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[13px] text-muted-dark/80">{t.hero.note}</p>
          </div>
        </div>
        </div>

        {/* Sector lexicon */}
        <div className="marquee relative z-10 border-y border-line-dark/70 bg-ink-950/60 py-4 backdrop-blur">
          <div className="marquee-track">
            {[0, 1].map((n) => (
              <ul key={n} className="flex shrink-0 items-center" aria-hidden={n === 1}>
                {t.lexicon.map((x) => (
                  <li key={x} className="flex items-center whitespace-nowrap px-6 font-mono text-[12px] uppercase tracking-[0.14em] text-muted-dark">
                    {x}<span className="ml-12 inline-block h-[5px] w-[5px] rotate-45 bg-brass/70" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {/* Product preview, tilting upright on scroll */}
        <div className="relative z-10 mx-auto max-w-[1200px] px-6 pb-24 pt-20">
          <ScrollTilt><HeroProduct lang={lang} /></ScrollTilt>
        </div>
      </section>

      {/* ---------------- PROBLEM ---------------- */}
      <section className="overflow-hidden border-b border-line bg-paper">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-24 lg:grid-cols-[1fr_1fr] lg:py-32">
          <Reveal>
            <Eyebrow>{t.problem.eyebrow}</Eyebrow>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.problem.title}</h2>
            <p className="mt-8 text-[17px] leading-8 text-ink-800">{t.problem.body}</p>
          </Reveal>
          <ToolScatter tools={t.problem.tools} label={t.problem.unified} />
        </div>
      </section>

      {/* ---------------- AUDIENCE ---------------- */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:py-28">
          <Reveal className="max-w-[760px]">
            <Eyebrow>{t.audience.eyebrow}</Eyebrow>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.audience.title}</h2>
          </Reveal>
          <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
            {t.audience.items.map((a, i) => (
              <Reveal key={a.k} delay={i * 80} className="bg-white">
                <div className="flex h-full flex-col p-8">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brass">{String(i + 1).padStart(2, "0")} · {a.k}</span>
                  <h3 className="mt-5 font-display text-[26px] leading-tight">{a.t}</h3>
                  <p className="mt-3 text-[14.5px] leading-6 text-muted">{a.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- MODULES ---------------- */}
      <section id="product" className="bg-paper">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:py-32">
          <Reveal className="max-w-[760px]">
            <Eyebrow>{t.modules.eyebrow}</Eyebrow>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.modules.title}</h2>
          </Reveal>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.modules.items.map((m, i) => (
              <Reveal key={m.k} delay={i * 60} className="h-full">
                <Tilt className="h-full rounded-xl border border-line bg-white p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] text-brass">{m.k}</span>
                    {"soon" in m && m.soon && <span className="rounded border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-muted">{t.modules.soon}</span>}
                  </div>
                  <h3 className="mt-4 text-[18px] font-medium tracking-tight">{m.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-6 text-muted">{m.body}</p>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- LIFECYCLE (dark) ---------------- */}
      <section id="process" className="relative bg-ink-950 text-paper">
        <div className="relative mx-auto max-w-[1200px] px-6 pt-24 lg:pt-32">
          <Reveal className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <Eyebrow dark>{t.lifecycle.eyebrow}</Eyebrow>
              <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.lifecycle.title}</h2>
            </div>
            <p className="text-[16px] leading-7 text-muted-dark">{t.lifecycle.body}</p>
          </Reveal>
        </div>
        <Lifecycle stages={t.lifecycle.stages} soon={t.lifecycle.soon} />
      </section>

      {/* ---------------- BLIND DEAL STUDIO ---------------- */}
      <section id="studio" className="border-y border-line bg-mist">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:py-32">
          <Reveal className="mb-12 grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <Eyebrow>{t.redaction.eyebrow}</Eyebrow>
              <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.redaction.title}</h2>
            </div>
            <p className="text-[16px] leading-7 text-ink-800">{t.redaction.body}</p>
          </Reveal>
          <Reveal><RedactionDemo t={t.redaction} /></Reveal>
        </div>
      </section>

      {/* ---------------- MATCHING (dark) ---------------- */}
      <section className="bg-ink-950 text-paper">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-32">
          <Reveal>
            <Eyebrow dark>{t.matching.eyebrow}</Eyebrow>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.matching.title}</h2>
            <p className="mt-6 text-[16px] leading-7 text-muted-dark">{t.matching.body}</p>
            <MatchingConstellation matches={t.matching.rows.map((r) => ({ name: r.name, score: r.score }))} />
          </Reveal>
          <Reveal delay={120}><MatchingDemo t={t.matching} /></Reveal>
        </div>
      </section>

      {/* ---------------- SECURITY ---------------- */}
      <section id="security" className="bg-paper">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:py-32">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
            <Reveal>
              <Eyebrow>{t.security.eyebrow}</Eyebrow>
              <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.security.title}</h2>
            </Reveal>
            <DisclosureStack t={t.security.stack} />
          </div>
          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {t.security.items.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <div className="border-t border-ink-900 pt-5">
                  <h3 className="text-[16px] font-medium">{s.title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-muted">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-14 max-w-[760px] text-[12.5px] leading-5 text-muted">{t.security.disclaimer}</p>
        </div>
      </section>

      {/* ---------------- PRICING ---------------- */}
      <section id="pricing" className="border-t border-line bg-mist">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:py-32">
          <Reveal className="text-center">
            <div className="flex justify-center"><Eyebrow>{t.pricing.eyebrow}</Eyebrow></div>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.pricing.title}</h2>
            <p className="mt-4 text-[15px] text-muted">{t.pricing.sub}</p>
          </Reveal>
          <div className="mt-14 grid gap-4 lg:grid-cols-4">
            {t.pricing.plans.map((p, i) => {
              const featured = "featured" in p && p.featured;
              return (
                <Reveal key={p.name} delay={i * 60}>
                  <Tilt max={4} className={`flex h-full flex-col rounded-xl border p-6 ${featured ? "border-ink-900 bg-ink-900 text-paper" : "border-line bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[15px] font-medium">{p.name}</h3>
                      {featured && <span className="rounded bg-brass px-2 py-0.5 text-[11px] font-medium text-ink-950">{t.pricing.popular}</span>}
                    </div>
                    <p className={`mt-1 text-[13px] ${featured ? "text-muted-dark" : "text-muted"}`}>{p.desc}</p>
                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="font-display text-[44px] leading-none">{p.price}</span>
                      <span className={`text-[13px] ${featured ? "text-muted-dark" : "text-muted"}`}>{t.pricing.perMonth}</span>
                    </div>
                    <ul className="mt-6 flex-1 space-y-2 text-[13.5px]">
                      {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-brass">—</span>{f}</li>)}
                    </ul>
                    <a href="#demo" className={`mt-7 rounded-md px-4 py-2.5 text-center text-[14px] font-medium transition ${featured ? "bg-brass text-ink-950 hover:bg-brass-soft" : "border border-line hover:border-ink-900"}`}>{t.pricing.cta}</a>
                  </Tilt>
                </Reveal>
              );
            })}
            <Reveal delay={200}>
              <div className="flex h-full flex-col rounded-xl border border-dashed border-ink-600/40 p-6">
                <h3 className="text-[15px] font-medium">{t.pricing.enterprise.name}</h3>
                <p className="mt-1 flex-1 text-[13px] text-muted">{t.pricing.enterprise.desc}</p>
                <a href="#demo" className="mt-7 rounded-md border border-line bg-white px-4 py-2.5 text-center text-[14px] font-medium transition hover:border-ink-900">{t.pricing.enterprise.cta}</a>
              </div>
            </Reveal>
          </div>
          <p className="mt-8 text-center text-[12.5px] text-muted">{t.pricing.note}</p>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section id="faq" className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
          <Reveal>
            <Eyebrow>{t.faq.eyebrow}</Eyebrow>
            <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.faq.title}</h2>
          </Reveal>
          <div className="divide-y divide-line border-y border-line">
            {t.faq.items.map((f) => (
              <details key={f.q} className="faq group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[16.5px] font-medium text-ink-900">
                  {f.q}
                  <span className="faq-icon relative h-4 w-4 shrink-0" aria-hidden="true" />
                </summary>
                <p className="mt-3 max-w-[640px] text-[15px] leading-7 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- DEMO ---------------- */}
      <section id="demo" className="relative isolate overflow-hidden bg-ink-950 text-paper">
        <div className="auth-glow pointer-events-none absolute inset-0 -z-10" />
        <div className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-50" />
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-6 py-24 lg:grid-cols-[1fr_1fr] lg:py-32">
          <div>
            <Reveal>
              <Eyebrow dark>{t.demo.eyebrow}</Eyebrow>
              <h2 className="font-display text-[36px] leading-[1.08] sm:text-[46px]">{t.demo.title}</h2>
              <p className="mt-6 text-[16px] leading-7 text-muted-dark">{t.demo.body}</p>
            </Reveal>
            <VaultStage className="pointer-events-none mx-auto mt-6 h-[300px] w-full max-w-[420px] sm:h-[360px]" />
          </div>
          <div className="auth-card rounded-2xl bg-paper p-6 text-ink-900 sm:p-8"><DemoForm t={t.demo} lang={lang} /></div>
        </div>
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="bg-ink-950 text-paper">
        <div className="mx-auto max-w-[1200px] px-6 pt-20">
          <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Logo inverted />
              <p className="mt-5 max-w-[320px] font-display text-[24px] italic leading-snug text-brass-soft">{t.footer.tagline}</p>
              <p className="mt-6 flex items-center gap-2 text-[12.5px] text-muted-dark"><span className="h-1.5 w-1.5 rounded-full bg-verified" />{t.footer.hosting}</p>
            </div>
            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark">{t.footer.product}</h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-paper/80">
                <li><a href="#product" className="hover:text-paper">{t.nav.product}</a></li>
                <li><a href="#process" className="hover:text-paper">{t.nav.process}</a></li>
                <li><a href="#security" className="hover:text-paper">{t.nav.security}</a></li>
                <li><a href="#pricing" className="hover:text-paper">{t.nav.pricing}</a></li>
                <li><Link href={`/${lang}/login`} className="hover:text-paper">{t.footer.signIn}</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark">{t.footer.legalTitle}</h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-paper/80">
                <li><Link href={`/${lang}/legal/aviso-legal`} className="hover:text-paper">{t.footer.legal}</Link></li>
                <li><Link href={`/${lang}/legal/privacidad`} className="hover:text-paper">{t.footer.privacy}</Link></li>
                <li><Link href={`/${lang}/legal/condiciones`} className="hover:text-paper">{t.footer.terms}</Link></li>
                <li><Link href={`/${lang}/legal/cookies`} className="hover:text-paper">Cookies</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark">{t.footer.company}</h3>
              <p className="mt-4 text-[13.5px] leading-6 text-paper/80">EFIGAN LOGISTICS, S.L.<br />CIF B75481051<br />Amposta (Tarragona), España</p>
            </div>
          </div>
          <div className="mt-16 overflow-hidden" aria-hidden="true">
            <div className="flex items-end gap-[2vw] text-paper/[0.07]">
              <span className="font-display text-[17vw] leading-[0.78] tracking-[-0.03em] lg:text-[215px]">Dealflow</span>
            </div>
          </div>
        </div>
        <div className="border-t border-line-dark/60">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-6 py-6 text-[12.5px] text-muted-dark sm:flex-row sm:justify-between">
            <span>© 2026 EFIGAN LOGISTICS, S.L. {t.footer.rights}</span>
            <span>Dealflow</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
