import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { getSite } from "@/i18n/site";
import { Logo } from "./Logo";
import { SiteLink } from "./SiteLink";

export function SiteFooter({ lang }: { lang: Locale }) {
  const s = getSite(lang), f = getDictionary(lang).footer, home = `/${lang}`;
  const col = (title: string, links: [string, string][]) => (
    <div>
      <h2 className="text-[13.5px] text-muted-dark">{title}</h2>
      <ul className="mt-3 text-[15px]">
        {links.map(([href, label]) => <li key={href}><SiteLink href={href} className="inline-block py-1.5 text-paper/85 transition-colors hover:text-paper">{label}</SiteLink></li>)}
      </ul>
    </div>
  );
  return (
    <footer className="bg-ink-900 text-paper">
      <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-20 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-6 max-w-[14em] text-[22px] font-semibold leading-[1.2]">{s.footer.tagline}</p>
          </div>
          {col(s.footer.product, [[`${home}#product`, s.nav.product], [`${home}#pasaporte`, s.nav.passport], [`${home}#cruce`, s.nav.matching], [`${home}#process`, s.nav.process], [`${home}#pricing`, s.nav.pricing], [`${home}/login`, s.nav.signIn]])}
          {col(s.footer.company, [[`${home}/empresa`, s.nav.company], [`${home}/seguridad`, s.nav.security], [`${home}#demo`, s.nav.demo]])}
          {col(s.footer.legal, [[`${home}/legal/aviso-legal`, f.legal], [`${home}/legal/privacidad`, f.privacy], [`${home}/legal/condiciones`, f.terms], [`${home}/legal/cookies`, "Cookies"]])}
        </div>
        <div className="mt-20 flex flex-col gap-2 border-t border-line-dark pt-6 text-[13.5px] text-muted-dark md:flex-row md:justify-between">
          <span>© 2026 EFIGAN LOGISTICS, S.L.U. NIF B75481051. {s.footer.rights}</span>
          <span>{s.footer.hosting}</span>
        </div>
      </div>
    </footer>
  );
}
