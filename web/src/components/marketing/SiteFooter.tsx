import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { getSite } from "@/i18n/site";
import { Logo } from "./Logo";
import { SiteLink } from "./SiteLink";

export function SiteFooter({ lang }: { lang: Locale }) {
  const s = getSite(lang), f = getDictionary(lang).footer, home = `/${lang}`;
  const col = (title: string, links: [string, string][]) => (
    <div>
      <h2 className="text-[15px] text-muted-dark">{title}</h2>
      <ul className="mt-3 text-[16px]">
        {links.map(([href, label]) => <li key={href}><SiteLink href={href} className="inline-block py-1.5 text-paper/85 transition-colors hover:text-paper">{label}</SiteLink></li>)}
      </ul>
    </div>
  );
  return (
    <footer className="bg-ink-950 text-paper">
      <div className="wide pb-8 pt-20">
        <div className="grid gap-12 md:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-6 max-w-[14em] text-[22px] font-semibold leading-[1.2]">{s.footer.tagline}</p>
          </div>
          {col(s.footer.product, [[`${home}#papeles`, s.nav.papers], [`${home}#quien`, s.nav.who], [`${home}#venta`, s.nav.sale], [`${home}#servicios`, s.nav.services], [`${home}#precio`, s.nav.pricing], [`${home}/demo#app`, s.nav.demo]])}
          {col(s.footer.company, [[`${home}/empresa`, s.nav.company], [`${home}/seguridad`, s.nav.security], [`${home}#demo`, s.nav.meet], [`${home}/login`, s.nav.signIn]])}
          {col(s.footer.legal, [[`${home}/legal/aviso-legal`, f.legal], [`${home}/legal/privacidad`, f.privacy], [`${home}/legal/condiciones`, f.terms], [`${home}/legal/cookies`, "Cookies"]])}
        </div>
        <div className="mt-20 flex flex-col gap-2 border-t border-line-dark pt-6 text-[15px] text-muted-dark md:flex-row md:justify-between">
          <span>© 2026 EFIGAN LOGISTICS, S.L.U. NIF B75481051. {s.footer.rights}</span>
          <span>{s.footer.hosting}</span>
        </div>
        <p className="mt-4 max-w-[80ch] text-[14px] text-muted-dark">{s.footer.credits}</p>
      </div>
    </footer>
  );
}
